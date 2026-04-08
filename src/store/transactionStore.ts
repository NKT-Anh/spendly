// ============================================================
// SPENDLY - Transaction Store v2 (Zustand Premium)
// ============================================================
import dayjs from 'dayjs';
import { create } from 'zustand';
import { transactionService } from '../services/transactionService';
import { AddTransactionForm, Transaction, TransactionGroup } from '../types';
import { useWalletStore } from './walletStore';

// DTO sạch cho việc thêm giao dịch (Amount phải là number)
export type AddTransactionData = Omit<AddTransactionForm, 'amount'> & { amount: number };

export interface TransactionStore {
  transactions: Transaction[];
  isLoading: boolean;
  error: string | null;

  // Computed state phục vụ UI
  groupedByDate: TransactionGroup[];
  totalExpenseThisMonth: number;
  totalIncomeThisMonth: number;

  // Actions
  fetchTransactions: (userId: string) => Promise<void>;
  fetchByMonth: (userId: string, month: string) => Promise<void>;
  addTransaction: (userId: string, data: AddTransactionData, imageUri?: string) => Promise<void>;
  updateTransaction: (transaction: Transaction, imageUri?: string) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  clearTransactions: () => void;
}

// ─── Helper: Xử lý dữ liệu tập trung (One-pass Processing) ──────────
// Tối ưu: Chỉ duyệt mảng 1 lần duy nhất để nhóm và tính tổng
const processTransactionData = (transactions: Transaction[], targetMonth: string) => {
  const map = new Map<string, TransactionGroup>();
  let expense = 0;
  let income = 0;

  for (const tx of transactions) {
    // 1. Nhóm theo ngày
    if (!map.has(tx.date)) {
      map.set(tx.date, {
        date: tx.date,
        transactions: [],
        totalExpense: 0,
        totalIncome: 0,
      });
    }
    const group = map.get(tx.date)!;
    group.transactions.push(tx);

    // 2. Tính tổng trong ngày
    if (tx.type === 'expense') group.totalExpense += tx.amount;
    else group.totalIncome += tx.amount;

    // 3. Tính tổng trong tháng mục tiêu (Denormalized month query)
    if (tx.month === targetMonth) {
      if (tx.type === 'expense') expense += tx.amount;
      else income += tx.amount;
    }
  }

  return {
    groupedByDate: Array.from(map.values()).sort((a, b) => b.date.localeCompare(a.date)),
    totalExpense: expense,
    totalIncome: income,
  };
};

export const useTransactionStore = create<TransactionStore>((set, get) => ({
  transactions: [],
  isLoading: false,
  error: null,
  groupedByDate: [],
  totalExpenseThisMonth: 0,
  totalIncomeThisMonth: 0,

  // Fetch tất cả (Home Screen)
  fetchTransactions: async (userId: string) => {
    set({ isLoading: true, error: null });
    try {
      const transactions = await transactionService.getAll(userId);
      const thisMonth = dayjs().format('YYYY-MM');
      const { groupedByDate, totalExpense, totalIncome } = processTransactionData(transactions, thisMonth);
      
      set({
        transactions,
        groupedByDate,
        totalExpenseThisMonth: totalExpense,
        totalIncomeThisMonth: totalIncome,
      });
    } catch (e) {
      set({ error: e instanceof Error ? e.message : 'Lỗi tải dữ liệu' });
    } finally {
      set({ isLoading: false });
    }
  },

  // Fetch theo tháng (Month Picker)
  fetchByMonth: async (userId: string, month: string) => {
    set({ isLoading: true, error: null });
    try {
      const transactions = await transactionService.getByMonth(userId, month);
      const { groupedByDate, totalExpense, totalIncome } = processTransactionData(transactions, month);
      
      set({
        transactions,
        groupedByDate,
        totalExpenseThisMonth: totalExpense,
        totalIncomeThisMonth: totalIncome,
      });
    } catch (e) {
      set({ error: e instanceof Error ? e.message : 'Lỗi tải dữ liệu theo tháng' });
    } finally {
      set({ isLoading: false });
    }
  },

  // Add Transaction
  addTransaction: async (userId: string, data: AddTransactionData, imageUri?: string) => {
    set({ isLoading: true, error: null });
    try {
      // Ép kiểu as any để tương thích với service nếu service chưa update type
      const newTx = await transactionService.add(userId, data as any, imageUri);

      // Đồng bộ số dư ví local ngay lập tức để UI phản ánh theo dữ liệu thu/chi mới.
      const walletStore = useWalletStore.getState();
      const targetWallet = walletStore.wallets.find((wallet) => wallet.id === newTx.walletId);
      if (targetWallet) {
        const balanceChange = newTx.type === 'expense' ? -newTx.amount : newTx.amount;
        walletStore.updateBalance(newTx.walletId, targetWallet.balance + balanceChange);
      }

      const updatedTransactions = [newTx, ...get().transactions];
      
      const thisMonth = dayjs().format('YYYY-MM');
      const { groupedByDate, totalExpense, totalIncome } = processTransactionData(updatedTransactions, thisMonth);

      set({
        transactions: updatedTransactions,
        groupedByDate,
        totalExpenseThisMonth: totalExpense,
        totalIncomeThisMonth: totalIncome,
      });
    } catch (e) {
      set({ error: e instanceof Error ? e.message : 'Không thể thêm giao dịch' });
      throw e;
    } finally {
      set({ isLoading: false });
    }
  },

  // Delete Transaction
  deleteTransaction: async (id: string) => {
    set({ isLoading: true });
    try {
      const deletingTx = get().transactions.find((tx) => tx.id === id);
      await transactionService.delete(id);

      if (deletingTx) {
        const walletStore = useWalletStore.getState();
        const targetWallet = walletStore.wallets.find((wallet) => wallet.id === deletingTx.walletId);
        if (targetWallet) {
          const rollbackAmount = deletingTx.type === 'expense' ? deletingTx.amount : -deletingTx.amount;
          walletStore.updateBalance(deletingTx.walletId, targetWallet.balance + rollbackAmount);
        }
      }

      const updatedTransactions = get().transactions.filter(tx => tx.id !== id);
      
      const thisMonth = dayjs().format('YYYY-MM');
      const { groupedByDate, totalExpense, totalIncome } = processTransactionData(updatedTransactions, thisMonth);

      set({
        transactions: updatedTransactions,
        groupedByDate,
        totalExpenseThisMonth: totalExpense,
        totalIncomeThisMonth: totalIncome,
      });
    } catch {
      set({ error: 'Lỗi khi xóa giao dịch' });
    } finally {
      set({ isLoading: false });
    }
  },

  // Update Transaction (đồng bộ như màn thêm: amount/type/category/date)
  updateTransaction: async (transaction: Transaction, imageUri?: string) => {
    set({ isLoading: true, error: null });
    try {
      const previousTx = get().transactions.find((tx) => tx.id === transaction.id);
      const updatedTx = await transactionService.update(transaction, imageUri);

      if (previousTx) {
        const walletStore = useWalletStore.getState();
        const previousEffect = previousTx.type === 'expense' ? -previousTx.amount : previousTx.amount;
        const updatedEffect = updatedTx.type === 'expense' ? -updatedTx.amount : updatedTx.amount;

        if (previousTx.walletId === updatedTx.walletId) {
          const wallet = walletStore.wallets.find((item) => item.id === updatedTx.walletId);
          if (wallet) {
            walletStore.updateBalance(updatedTx.walletId, wallet.balance + (-previousEffect + updatedEffect));
          }
        } else {
          const previousWallet = walletStore.wallets.find((item) => item.id === previousTx.walletId);
          if (previousWallet) {
            walletStore.updateBalance(previousTx.walletId, previousWallet.balance - previousEffect);
          }

          const updatedWallet = walletStore.wallets.find((item) => item.id === updatedTx.walletId);
          if (updatedWallet) {
            walletStore.updateBalance(updatedTx.walletId, updatedWallet.balance + updatedEffect);
          }
        }
      }

      const updatedTransactions = get().transactions.map(tx =>
        tx.id === updatedTx.id ? updatedTx : tx
      );

      const thisMonth = dayjs().format('YYYY-MM');
      const { groupedByDate, totalExpense, totalIncome } = processTransactionData(updatedTransactions, thisMonth);

      set({
        transactions: updatedTransactions,
        groupedByDate,
        totalExpenseThisMonth: totalExpense,
        totalIncomeThisMonth: totalIncome,
      });
    } catch (e) {
      set({ error: e instanceof Error ? e.message : 'Không thể cập nhật giao dịch' });
      throw e;
    } finally {
      set({ isLoading: false });
    }
  },

  clearTransactions: () =>
    set({
      transactions: [],
      groupedByDate: [],
      totalExpenseThisMonth: 0,
      totalIncomeThisMonth: 0,
      error: null,
    }),
}));
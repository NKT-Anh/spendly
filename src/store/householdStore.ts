// ============================================================
// SPENDLY - Household Store (Senior & Type-Safe Version)
// ============================================================
import dayjs from 'dayjs';
import { create } from 'zustand';
import {
  CategoryId,
  SpendingGroup as Household,
  SpendingGroupAlert as HouseholdAlert,
  SpendingGroupRole as HouseholdRole,
  SpendingGroupStats as HouseholdStats,
  SpendingGroupTransaction as HouseholdTransaction,
  MemberQuota,
  SharedWallet,
  TransactionType,
  WalletType
} from '../types';

// Helper tạo ID duy nhất (Prefix giúp debug dễ hơn)
const genId = (prefix: string): string => 
  `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000000)}`;

// Helper tạo Alert thông minh
const createAlert = (householdId: string, type: HouseholdAlert['type'], message: string, severity: HouseholdAlert['severity']): HouseholdAlert => ({
  id: genId('alert'),
  spendingGroupId: householdId,
  type,
  message,
  severity,
  createdAt: Date.now(),
});

export interface HouseholdStore {
  // --- State ---
  households: Household[];
  activeHouseholdId: string | null;
  sharedWallets: SharedWallet[];
  transactions: HouseholdTransaction[];
  memberQuotas: MemberQuota[];
  alerts: HouseholdAlert[];
  isLoading: boolean;
  isOnline: boolean;

  // --- Read Actions (Selectors) ---
  getActiveHousehold: () => Household | null;
  getStats: (month?: string) => HouseholdStats;
    
  // --- Write Actions ---
  switchHousehold: (id: string) => void;
  createHousehold: (payload: { adminUserId: string; adminName: string; name: string; avatar?: string }) => void;
  inviteMember: (email: string, role?: HouseholdRole) => void;
  removeMember: (userId: string) => void;
  createSharedWallet: (payload: { name: string; type: WalletType; initialBalance: number; createdBy: string }) => void;
  setMemberQuota: (userId: string, limitAmount: number) => void;

  // --- Transaction Logic ---
  addGroupTransaction: (payload: {
    sharedWalletId: string;
    performedBy: string;
    performerName: string;
    type: TransactionType;
    amount: number;
    categoryId: CategoryId;
    categoryName: string;
    note: string;
    date?: string;
  }) => void;
}

export const useHouseholdStore = create<HouseholdStore>((set, get) => ({
  // --- Initial States ---
  households: [],
  activeHouseholdId: null,
  sharedWallets: [],
  transactions: [],
  memberQuotas: [],
  alerts: [],
  isLoading: false,
  isOnline: true,

  // --- Selectors ---
  getActiveHousehold: () => {
    const { households, activeHouseholdId } = get();
    return households.find((h) => h.id === activeHouseholdId) || null;
  },

  switchHousehold: (id) => set({ activeHouseholdId: id }),

  // --- Household Management ---
  createHousehold: ({ adminUserId, adminName, name, avatar }) => {
    const now = Date.now();
    const newId = genId('hh');
    const newHH: Household = {
      id: newId,
      name,
      avatar,
      adminId: adminUserId,
      memberIds: [adminUserId],
      members: [{ userId: adminUserId, role: 'admin', status: 'active', name: adminName, joinedAt: now }],
      createdAt: now,
      updatedAt: now,
    };

    set((state) => ({
      households: [newHH, ...state.households],
      activeHouseholdId: newId,
      alerts: [
        createAlert(newId, 'transaction', `Nhóm "${name}" đã sẵn sàng!`, 'info'),
        ...state.alerts,
      ],
    }));
  },

  // --- Member Management ---
  inviteMember: (email, role = 'member') => {
    const activeId = get().activeHouseholdId;
    if (!activeId) return;

    // Giả lập logic invite (Service sẽ handle Firebase thực tế)
    set((state) => ({
      alerts: [
        createAlert(activeId, 'transaction', `Đã gửi lời mời tới ${email}`, 'info'),
        ...state.alerts,
      ],
    }));
  },

  removeMember: (userId) => {
    const { activeHouseholdId, households } = get();
    if (!activeHouseholdId) return;

    set((state) => ({
      households: state.households.map((h) =>
        h.id === activeHouseholdId
          ? { ...h, members: h.members.filter((m) => m.userId !== userId), updatedAt: Date.now() }
          : h
      ),
      memberQuotas: state.memberQuotas.filter((q) => q.userId !== userId),
    }));
  },

  // --- Wallet Management ---
  createSharedWallet: (payload) => {
    const activeId = get().activeHouseholdId;
    if (!activeId) return;

    const newWallet: SharedWallet = {
      id: genId('sw'),
      spendingGroupId: activeId,
      name: payload.name,
      type: payload.type,
      balance: payload.initialBalance,
      createdBy: payload.createdBy,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    set((state) => ({
      sharedWallets: [newWallet, ...state.sharedWallets],
      alerts: [
        createAlert(activeId, 'transaction', `Ví "${payload.name}" đã được tạo`, 'info'),
        ...state.alerts,
      ],
    }));
  },

  // --- Core Transaction Logic (Phần quan trọng nhất) ---
  addGroupTransaction: (payload) => {
    const state = get();
    const activeId = state.activeHouseholdId;
    if (!activeId) return;

    const txDate = payload.date ?? dayjs().format('YYYY-MM-DD');
    const txMonth = dayjs(txDate).format('YYYY-MM');

    const newTx: HouseholdTransaction = {
      ...payload,
      id: genId('htx'),
      spendingGroupId: activeId,
      date: txDate,
      month: txMonth,
      year: dayjs(txDate).format('YYYY'),
      timestamp: Date.now(),
      isOfflinePending: !state.isOnline,
    };

    // 1. Cập nhật Số dư Ví (Atomic update)
    const nextWallets = state.sharedWallets.map((w) => {
      if (w.id === payload.sharedWalletId) {
        const delta = payload.type === 'income' ? payload.amount : -payload.amount;
        return { ...w, balance: w.balance + delta, updatedAt: Date.now() };
      }
      return w;
    });

    // 2. Xử lý Alert & Quota
    const nextAlerts = [...state.alerts];
    const userQuota = state.memberQuotas.find((q) => q.spendingGroupId === activeId && q.userId === payload.performedBy);

    if (userQuota && payload.type === 'expense') {
      const spentThisMonth = [newTx, ...state.transactions]
        .filter((t) => t.spendingGroupId === activeId && t.performedBy === payload.performedBy && t.month === txMonth && t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);

      if (spentThisMonth > userQuota.limitAmount) {
        nextAlerts.unshift(createAlert(activeId, 'quota', `⚠️ ${payload.performerName} chi tiêu vượt hạn mức!`, 'warning'));
      }
    }

    // Messenger style notification
    nextAlerts.unshift(createAlert(activeId, 'transaction', `💸 ${payload.performerName}: ${payload.amount.toLocaleString()}đ cho ${payload.categoryName}`, 'info'));

    set({
      transactions: [newTx, ...state.transactions],
      sharedWallets: nextWallets,
      alerts: nextAlerts.slice(0, 50),
    });
  },

  // --- Statistics Selector ---
  getStats: (month) => {
    const state = get();
    const activeId = state.activeHouseholdId;
    const targetMonth = month ?? dayjs().format('YYYY-MM');

    const result: HouseholdStats = {
      totalIncome: 0,
      totalExpense: 0,
      balance: 0,
      byMember: [],
      byCategory: [],
      byWallet: [],
      goals: [],
    };

    if (!activeId) return result;

    const filteredTxs = state.transactions.filter((t) => t.spendingGroupId === activeId && t.month === targetMonth);

    const memberMap = new Map<string, { userId: string; name: string; income: number; expense: number }>();
    const categoryMap = new Map<CategoryId, { categoryId: CategoryId; name: string; amount: number }>();

    filteredTxs.forEach((tx) => {
      if (tx.type === 'income') result.totalIncome += tx.amount;
      else result.totalExpense += tx.amount;

      // Group by Member
      const m = memberMap.get(tx.performedBy) || { userId: tx.performedBy, name: tx.performerName, income: 0, expense: 0 };
      if (tx.type === 'income') m.income += tx.amount;
      else m.expense += tx.amount;
      memberMap.set(tx.performedBy, m);

      // Group by Category
      if (tx.type === 'expense') {
        const c = categoryMap.get(tx.categoryId) || { categoryId: tx.categoryId, name: tx.categoryName, amount: 0 };
        c.amount += tx.amount;
        categoryMap.set(tx.categoryId, c);
      }
    });

    result.balance = result.totalIncome - result.totalExpense;
    result.byMember = Array.from(memberMap.values()).sort((a, b) => b.expense - a.expense);
    result.byCategory = Array.from(categoryMap.values()).sort((a, b) => b.amount - a.amount);

    return result;
  },

  setMemberQuota: (userId, limitAmount) => {
    const activeId = get().activeHouseholdId;
    if (!activeId) return;

    const newQuota: MemberQuota = {
      spendingGroupId: activeId,
      userId,
      limitAmount,
      period: 'month',
      scope: 'member',
      updatedAt: Date.now(),
    };

    set((state) => ({
      memberQuotas: [newQuota, ...state.memberQuotas.filter((q) => q.userId !== userId || q.spendingGroupId !== activeId)],
    }));
  },
}));
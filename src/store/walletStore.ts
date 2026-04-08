// ============================================================
// SPENDLY - Wallet Store (Zustand)
// Quản lý ví tiền: cash, bank, e-wallet, savings
// ============================================================
import { create } from 'zustand';
import { CreateWalletInput, walletService } from '../services/walletService';
import { Wallet } from '../types';

export interface WalletStore {
  wallets: Wallet[];
  selectedWalletId: string | null;
  isLoading: boolean;
  error: string | null;

  // Actions
  setWallets: (wallets: Wallet[]) => void;
  fetchWallets: (userId: string) => Promise<void>;
  createWallet: (userId: string, payload: CreateWalletInput) => Promise<void>;
  editWallet: (walletId: string, updates: Partial<Pick<Wallet, 'name' | 'type' | 'balance' | 'color' | 'icon'>>) => Promise<void>;
  removeWallet: (walletId: string) => Promise<void>;
  selectWallet: (walletId: string) => void;
  addWallet: (wallet: Wallet) => void;
  updateWallet: (wallet: Wallet) => void;
  deleteWallet: (walletId: string) => void;
  updateBalance: (walletId: string, newBalance: number) => void;
  getTotalBalance: () => number;
  getSelectedWallet: () => Wallet | null;
}

export const useWalletStore = create<WalletStore>((set, get) => ({
  wallets: [],
  selectedWalletId: null,
  isLoading: false,
  error: null,

  setWallets: (wallets) => {
    set({ wallets });
    // Auto-select first wallet if none selected
    if (!get().selectedWalletId && wallets.length > 0) {
      set({ selectedWalletId: wallets[0].id });
    }
  },

  fetchWallets: async (userId) => {
    set({ isLoading: true, error: null });
    try {
      let wallets = await walletService.getByUser(userId);

      if (wallets.length === 0) {
        await walletService.ensureDefaultWallet(userId);
        wallets = await walletService.getByUser(userId);
      }

      set({ wallets });

      if (!get().selectedWalletId && wallets.length > 0) {
        set({ selectedWalletId: wallets[0].id });
      }
    } catch (e) {
      set({ error: e instanceof Error ? e.message : 'Không thể tải danh sách ví' });
    } finally {
      set({ isLoading: false });
    }
  },

  createWallet: async (userId, payload) => {
    set({ isLoading: true, error: null });
    try {
      const newWallet = await walletService.create(userId, payload);
      const wallets = [newWallet, ...get().wallets];
      set({ wallets, selectedWalletId: newWallet.id });
    } catch (e) {
      set({ error: e instanceof Error ? e.message : 'Không thể tạo ví mới' });
      throw e;
    } finally {
      set({ isLoading: false });
    }
  },

  editWallet: async (walletId, updates) => {
    set({ isLoading: true, error: null });
    try {
      await walletService.update(walletId, updates);
      const wallets = get().wallets.map((w) =>
        w.id === walletId ? { ...w, ...updates, updatedAt: Date.now() } : w
      );
      set({ wallets });
    } catch (e) {
      set({ error: e instanceof Error ? e.message : 'Không thể cập nhật ví' });
      throw e;
    } finally {
      set({ isLoading: false });
    }
  },

  removeWallet: async (walletId) => {
    set({ isLoading: true, error: null });
    try {
      await walletService.delete(walletId);
      get().deleteWallet(walletId);
    } catch (e) {
      set({ error: e instanceof Error ? e.message : 'Không thể xóa ví' });
      throw e;
    } finally {
      set({ isLoading: false });
    }
  },

  selectWallet: (walletId) => {
    set({ selectedWalletId: walletId });
  },

  addWallet: (wallet) => {
    const current = get().wallets;
    set({ wallets: [...current, wallet], selectedWalletId: wallet.id });
  },

  updateWallet: (wallet) => {
    const current = get().wallets;
    set({ wallets: current.map((w) => (w.id === wallet.id ? wallet : w)) });
  },

  deleteWallet: (walletId) => {
    const current = get().wallets;
    const filtered = current.filter((w) => w.id !== walletId);
    set({ wallets: filtered });
    // Auto-select first wallet if deleted one was selected
    if (get().selectedWalletId === walletId && filtered.length > 0) {
      set({ selectedWalletId: filtered[0].id });
    }
  },

  updateBalance: (walletId, newBalance) => {
    const current = get().wallets;
    set({ wallets: current.map((w) => (w.id === walletId ? { ...w, balance: newBalance } : w)) });
  },

  getTotalBalance: () => {
    return get().wallets.reduce((sum, w) => sum + w.balance, 0);
  },

  getSelectedWallet: () => {
    const selectedId = get().selectedWalletId;
    return get().wallets.find((w) => w.id === selectedId) || null;
  },
}));

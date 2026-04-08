// ============================================================
// SPENDLY - SpendingGroup Store (Production Realtime + Zustand)
// ============================================================
import dayjs from 'dayjs';
import { create } from 'zustand';
import { notificationService } from '../services/notificationService';
import { spendingGroupService } from '../services/spendingGroupService';
import {
  CategoryId,
  MemberQuota,
  SharedWallet,
  SpendingGroup,
  SpendingGroupActivityLog,
  SpendingGroupAlert,
  SpendingGroupMember,
  SpendingGroupStats,
  SpendingGroupTransaction,
  WalletType
} from '../types';
import { useAuthStore } from './authStore';

// Helper tạo Alert
const genId = (prefix: string): string => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000000)}`;

const pushAlertWithNotify = (title: string, message: string, data?: any) => {
  notificationService.scheduleLocalNotification(title, message, data).catch(console.error);
};

const createAlert = (spendingGroupId: string, type: SpendingGroupAlert['type'], message: string, severity: SpendingGroupAlert['severity']): SpendingGroupAlert => {
  return {
    id: genId('alert'),
    spendingGroupId,
    type,
    message,
    severity,
    createdAt: Date.now(),
  };
};

export interface SpendingGroupStore {
  // --- State ---
  spendingGroups: SpendingGroup[];
  activeSpendingGroupId: string | null;
  sharedWallets: SharedWallet[];
  transactions: SpendingGroupTransaction[];
  memberQuotas: MemberQuota[];
  alerts: SpendingGroupAlert[];
  activityLogs: SpendingGroupActivityLog[];
  isLoading: boolean;
  isOnline: boolean;

  // --- Listeners Unsubscribe Functions ---
  _unsubGroups: (() => void) | null;
  _unsubWallets: (() => void) | null;
  _unsubTxs: (() => void) | null;
  _unsubQuotas: (() => void) | null;
  _unsubLogs: (() => void) | null;

  // --- Read Actions ---
  getActiveSpendingGroup: () => SpendingGroup | null;
  getSpendingGroupWallets: (spendingGroupId?: string) => SharedWallet[];
  getStats: (month?: string) => SpendingGroupStats;

  // --- Init & Sync ---
  initSync: (userId: string) => void;
  cleanup: () => void;
  setOnlineStatus: (status: boolean) => void;

  // --- Write Actions ---
  switchSpendingGroup: (id: string) => void;
  createSpendingGroup: (payload: { adminUserId: string; adminName: string; name: string; avatar?: string }) => Promise<void>;
  inviteMember: (spendingGroupId: string, email: string) => Promise<void>;
  respondToInvite: (spendingGroupId: string, action: 'accept' | 'reject') => Promise<void>;
  removeMember: (userId: string, userName: string) => Promise<void>;
  createSharedWallet: (payload: { name: string; type: WalletType; initialBalance: number; createdBy: string }) => Promise<void>;
  deleteSharedWallet: (walletId: string, walletName: string) => Promise<void>;
  setMemberQuota: (userId: string, targetName: string, limitAmount: number) => Promise<void>;
  addGroupTransaction: (payload: Omit<SpendingGroupTransaction, 'id' | 'timestamp' | 'spendingGroupId'>) => Promise<void>;
  requestToJoinGroup: (groupName: string) => Promise<void>;
  adminApproveJoinRequest: (spendingGroupId: string, targetUserId: string, action: 'accept' | 'reject') => Promise<void>;
}

export const useSpendingGroupStore = create<SpendingGroupStore>((set, get) => ({
  spendingGroups: [],
  activeSpendingGroupId: null,
  sharedWallets: [],
  transactions: [],
  memberQuotas: [],
  alerts: [],
  activityLogs: [],
  isLoading: true,
  isOnline: true,

  _unsubGroups: null,
  _unsubWallets: null,
  _unsubTxs: null,
  _unsubQuotas: null,
  _unsubLogs: null,

  getActiveSpendingGroup: () => {
    const { spendingGroups, activeSpendingGroupId } = get();
    return spendingGroups.find((h) => h.id === activeSpendingGroupId) || null;
  },

  getSpendingGroupWallets: () => {
    return get().sharedWallets; // Already synced to active group
  },

  // 1. Khởi tạo đồng bộ Realtime
  initSync: (userId: string) => {
    get().cleanup();

    set({ isLoading: true });

    // Lắng nghe danh sách SpendingGroups mình có mặt
    const unsubGroups = spendingGroupService.subscribeMyGroups(userId, (groups) => {
      set({ spendingGroups: groups, isLoading: false });

      // Nếu chưa có activeGroup mà vừa sync về có nhóm -> Tự chọn nhóm đầu tiên
      const currentActive = get().activeSpendingGroupId;
      if (!currentActive && groups.length > 0) {
        get().switchSpendingGroup(groups[0].id);
      } else if (currentActive && !groups.some(g => g.id === currentActive)) {
        // Nếu bị kick khỏi nhóm đang chọn
        get().switchSpendingGroup(groups.length > 0 ? groups[0].id : '');
      }
    });

    set({ _unsubGroups: unsubGroups });
  },

  // 2. Clear Listener khi unmount
  cleanup: () => {
    const state = get();
    if (state._unsubGroups) state._unsubGroups();
    if (state._unsubWallets) state._unsubWallets();
    if (state._unsubTxs) state._unsubTxs();
    if (state._unsubQuotas) state._unsubQuotas();
    set({ _unsubGroups: null, _unsubWallets: null, _unsubTxs: null, _unsubQuotas: null, alerts: [] });
  },

  setOnlineStatus: (status: boolean) => set({ isOnline: status }),

  // 3. Chuyển nhóm và thiết lập Listener cho Nhóm đó
  switchSpendingGroup: (id) => {
    if (!id || get().activeSpendingGroupId === id) return;
    set({ activeSpendingGroupId: id });

    const state = get();
    if (state._unsubWallets) state._unsubWallets();
    if (state._unsubTxs) state._unsubTxs();
    if (state._unsubQuotas) state._unsubQuotas();
    if (state._unsubLogs) state._unsubLogs();

    const unsubWallets = spendingGroupService.subscribeSharedWallets(id, (wallets) => set({ sharedWallets: wallets }));
    const unsubQuotas = spendingGroupService.subscribeQuotas(id, (quotas) => set({ memberQuotas: quotas }));
    const unsubLogs = spendingGroupService.subscribeActivityLogs(id, (logs) => set({ activityLogs: logs }));

    // Default load transactions of current month
    const thisMonth = dayjs().format('YYYY-MM');
    const unsubTxs = spendingGroupService.subscribeGroupTransactions(id, thisMonth, (txs) => {
      set({ transactions: txs });
    });

    set({
      _unsubWallets: unsubWallets,
      _unsubQuotas: unsubQuotas,
      _unsubTxs: unsubTxs,
      _unsubLogs: unsubLogs
    });
  },

  createSpendingGroup: async ({ adminUserId, adminName, name, avatar }) => {
    try {
      set({ isLoading: true });
      await spendingGroupService.createSpendingGroup(adminUserId, adminName, name);
      // onSnapshot sẽ tự mang data về, ta chỉ cần thông báo UI thành công (hoặc toast).
    } catch (e) {
      console.error(e);
    } finally {
      set({ isLoading: false });
    }
  },

  inviteMember: async (spendingGroupId: string, email: string) => {
    const { user } = useAuthStore.getState();
    if (!user) return;

    try {
      const target = await spendingGroupService.findUserByEmail(email);
      if (!target) throw new Error('Không tìm thấy người dùng với email này');

      // Optimistic UI: Thêm vào danh sách tạm thời với status pending
      set(state => {
        const groups = [...state.spendingGroups];
        const groupIndex = groups.findIndex(g => g.id === spendingGroupId);
        if (groupIndex !== -1) {
          const newMember: SpendingGroupMember = {
            userId: target.uid,
            name: target.name,
            email: email,
            role: 'member',
            status: 'pending',
            joinedAt: Date.now()
          };
          groups[groupIndex] = {
            ...groups[groupIndex],
            members: [...groups[groupIndex].members, newMember]
          };
        }
        return { spendingGroups: groups };
      });

      await spendingGroupService.inviteMember(spendingGroupId, user.id, user.name, {
        uid: target.uid,
        name: target.name,
        email: email
      });

      const msg = `Đã gửi lời mời tới ${target.name}`;
      set((s) => ({ alerts: [createAlert(spendingGroupId, 'transaction', msg, 'info'), ...s.alerts] }));
      pushAlertWithNotify('Lời mời nhóm', msg);
    } catch (e: any) {
      console.error(e);
      throw e; // Để UI xử lý báo lỗi
    }
  },

  respondToInvite: async (spendingGroupId, action) => {
    const { user } = useAuthStore.getState();
    if (!user) return;
    try {
      await spendingGroupService.respondToInvite(spendingGroupId, user.id, action);
    } catch (e) { console.error(e); }
  },

  removeMember: async (userId, userName) => {
    const activeId = get().activeSpendingGroupId;
    const { user } = useAuthStore.getState();
    if (!activeId || !user) return;

    try {
      await spendingGroupService.removeMember(activeId, user.id, user.name, userId, userName);
    } catch (e) { console.error(e); }
  },

  createSharedWallet: async (payload) => {
    const activeId = get().activeSpendingGroupId;
    const { user } = useAuthStore.getState();
    if (!activeId || !user) return;

    try {
      await spendingGroupService.createSharedWallet({
        name: payload.name,
        type: payload.type,
        balance: payload.initialBalance,
        createdBy: payload.createdBy,
        spendingGroupId: activeId
      }, user.name);

      const msg = `Ví ${payload.name} đã tạo!`;
      set((s) => ({ alerts: [createAlert(activeId, 'transaction', msg, 'info'), ...s.alerts] }));
      pushAlertWithNotify('Quỹ chung mới', msg);
    } catch (e) { console.error(e); }
  },

  deleteSharedWallet: async (walletId, walletName) => {
    const activeId = get().activeSpendingGroupId;
    const { user } = useAuthStore.getState();
    if (!activeId || !user) return;

    try {
      await spendingGroupService.deleteSharedWallet(activeId, walletId, walletName, user.id, user.name);
    } catch (e) { console.error(e); }
  },

  addGroupTransaction: async (payload) => {
    const activeId = get().activeSpendingGroupId;
    if (!activeId) return;

    try {
      const txDate = payload.date ?? dayjs().format('YYYY-MM-DD');
      const txMonth = dayjs(txDate).format('YYYY-MM');

      await spendingGroupService.addGroupTransaction({
        ...payload,
        spendingGroupId: activeId,
        date: txDate,
        month: txMonth,
        year: dayjs(txDate).format('YYYY'),
      });

      // Trigger Alert if over quota.
      // Wait, realistically, Quota check should be here or in Cloud Functions. We do it locally for now.
      const userQuota = get().memberQuotas.find(q => q.userId === payload.performedBy);
      if (userQuota && payload.type === 'expense') {
        // We just calculate approximate spent. Proper way is a cloud function sum. 
        const spent = get().transactions.filter(t => t.performedBy === payload.performedBy && t.type === 'expense' && t.month === txMonth).reduce((acc, t) => acc + t.amount, 0) + payload.amount;
        if (spent > userQuota.limitAmount) {
          const msg = `⚠️ ${payload.performerName} đã chi tiêu vượt hạn mức!`;
          set(s => ({ alerts: [createAlert(activeId, 'quota', msg, 'warning'), ...s.alerts] }));
          pushAlertWithNotify('Cảnh báo ngân sách', msg);
        }
      }

      const infoMsg = `💸 ${payload.performerName}: ${payload.amount.toLocaleString()}đ -> ${payload.categoryName}`;
      set(s => ({ alerts: [createAlert(activeId, 'transaction', infoMsg, 'info'), ...s.alerts] }));
      pushAlertWithNotify('Giao dịch mới', infoMsg);
    } catch (e) { console.error(e); }
  },

  getStats: (month) => {
    const state = get();
    const activeId = state.activeSpendingGroupId;
    const targetMonth = month ?? dayjs().format('YYYY-MM');

    const result: SpendingGroupStats = {
      totalIncome: 0, totalExpense: 0, balance: 0,
      byMember: [], byCategory: [], byWallet: [], goals: [],
    };

    if (!activeId) return result;

    const filteredTxs = state.transactions.filter((t) => t.month === targetMonth);
    const memberMap = new Map<string, { userId: string; name: string; income: number; expense: number }>();
    const categoryMap = new Map<CategoryId, { categoryId: CategoryId; name: string; amount: number }>();

    filteredTxs.forEach((tx) => {
      if (tx.type === 'income') result.totalIncome += tx.amount;
      else result.totalExpense += tx.amount;

      const m = memberMap.get(tx.performedBy) || { userId: tx.performedBy, name: tx.performerName, income: 0, expense: 0 };
      if (tx.type === 'income') m.income += tx.amount;
      else m.expense += tx.amount;
      memberMap.set(tx.performedBy, m);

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

  setMemberQuota: async (userId, targetName, limitAmount) => {
    const activeId = get().activeSpendingGroupId;
    const { user } = useAuthStore.getState();
    if (!activeId || !user) return;

    try {
      await spendingGroupService.setMemberQuota({
        spendingGroupId: activeId,
        userId,
        limitAmount,
        period: 'month',
        scope: 'member',
        updatedAt: Date.now()
      }, user.id, user.name, targetName);
    } catch (e) { console.error(e); }
  },

  requestToJoinGroup: async (groupName: string) => {
    const { user } = useAuthStore.getState();
    if (!user) throw new Error('Chưa đăng nhập');

    const group = await spendingGroupService.findGroupByName(groupName);
    if (!group) throw new Error(`Không tìm thấy nhóm có tên "${groupName}"`);

    await spendingGroupService.requestToJoin(group.id, user.id, user.name);
  },

  adminApproveJoinRequest: async (spendingGroupId: string, targetUserId: string, action: 'accept' | 'reject') => {
    try {
      await spendingGroupService.respondToInvite(spendingGroupId, targetUserId, action);
    } catch (e) { console.error(e); throw e; }
  },
}));
// ============================================================
// SPENDLY - Family Store (Zustand)
// Thin action layer — real-time data lives in hooks
// ============================================================
import { create } from 'zustand';
import * as familyService from '../services/familyService';
import type { Family, FamilyMember, FamilyTransaction } from '../types';

export interface FamilyStore {
  // ── Mutation loading/error state ─────────────────────────
  isLoading: boolean;
  error: string | null;

  // ── Actions ───────────────────────────────────────────────
  createFamily: (name: string, userId: string, userName: string) => Promise<Family>;

  joinFamily: (
    inviteCode: string,
    userId: string,
    userName: string,
  ) => Promise<void>;

  inviteMemberByEmail: (
    familyId: string,
    email: string,
  ) => Promise<void>;

  approveRequest: (
    memberId: string,
    issuerId: string,
    ownerId: string,
  ) => Promise<void>;

  rejectRequest: (
    memberId: string,
    issuerId: string,
    ownerId: string,
  ) => Promise<void>;

  removeMember: (
    memberId: string,
    issuerId: string,
    ownerId: string,
  ) => Promise<void>;

  addTransaction: (
    payload: Omit<FamilyTransaction, 'id'>,
  ) => Promise<FamilyTransaction>;

  updateTransaction: (
    txId: string,
    updates: Partial<Pick<FamilyTransaction, 'type' | 'amount' | 'category' | 'note'>>,
  ) => Promise<void>;

  deleteTransaction: (
    txId: string,
  ) => Promise<void>;

  deleteFamily: (
    familyId: string,
    requesterId: string,
    ownerId: string,
  ) => Promise<void>;

  clearError: () => void;
}

export const useFamilyStore = create<FamilyStore>((set) => ({
  isLoading: false,
  error: null,

  // ── Create ──────────────────────────────────────────────
  createFamily: async (name, userId, userName) => {
    set({ isLoading: true, error: null });
    try {
      const family = await familyService.createFamily(name, userId, userName);
      return family;
    } catch (e: any) {
      set({ error: e.message });
      throw e;
    } finally {
      set({ isLoading: false });
    }
  },

  // ── Join ────────────────────────────────────────────────
  joinFamily: async (inviteCode, userId, userName) => {
    set({ isLoading: true, error: null });
    try {
      await familyService.joinFamily(inviteCode, userId, userName);
    } catch (e: any) {
      set({ error: e.message });
      throw e;
    } finally {
      set({ isLoading: false });
    }
  },

  // ── Invite ──────────────────────────────────────────────
  inviteMemberByEmail: async (familyId, email) => {
    set({ isLoading: true, error: null });
    try {
      if (!email.includes('@')) throw new Error('Email không hợp lệ.');
      await familyService.inviteMemberByEmail(familyId, email);
    } catch (e: any) {
      set({ error: e.message });
      throw e;
    } finally {
      set({ isLoading: false });
    }
  },

  // ── Approve request (owner only) ────────────────────────
  approveRequest: async (memberId, issuerId, ownerId) => {
    if (issuerId !== ownerId) throw new Error('Chỉ chủ nhóm mới có thể duyệt thành viên.');
    set({ isLoading: true, error: null });
    try {
      await familyService.approveRequest(memberId);
    } catch (e: any) {
      set({ error: e.message });
      throw e;
    } finally {
      set({ isLoading: false });
    }
  },

  // ── Reject request (owner only) ─────────────────────────
  rejectRequest: async (memberId, issuerId, ownerId) => {
    if (issuerId !== ownerId) throw new Error('Chỉ chủ nhóm mới có thể từ chối.');
    set({ isLoading: true, error: null });
    try {
      await familyService.rejectRequest(memberId);
    } catch (e: any) {
      set({ error: e.message });
      throw e;
    } finally {
      set({ isLoading: false });
    }
  },

  // ── Remove member (owner only) ──────────────────────────
  removeMember: async (memberId, issuerId, ownerId) => {
    if (issuerId !== ownerId) throw new Error('Chỉ chủ nhóm mới có thể xóa thành viên.');
    set({ isLoading: true, error: null });
    try {
      await familyService.removeMember(memberId);
    } catch (e: any) {
      set({ error: e.message });
      throw e;
    } finally {
      set({ isLoading: false });
    }
  },

  // ── Add transaction ─────────────────────────────────────
  addTransaction: async (payload) => {
    set({ isLoading: true, error: null });
    try {
      const tx = await familyService.addFamilyTransaction(payload);
      return tx;
    } catch (e: any) {
      set({ error: e.message });
      throw e;
    } finally {
      set({ isLoading: false });
    }
  },

  // ── Update transaction (edit) ───────────────────────────
  updateTransaction: async (txId, updates) => {
    set({ isLoading: true, error: null });
    try {
      await familyService.updateFamilyTransaction(txId, updates);
    } catch (e: any) {
      set({ error: e.message });
      throw e;
    } finally {
      set({ isLoading: false });
    }
  },

  // ── Delete transaction ──────────────────────────────────
  deleteTransaction: async (txId) => {
    set({ isLoading: true, error: null });
    try {
      await familyService.deleteFamilyTransaction(txId);
    } catch (e: any) {
      set({ error: e.message });
      throw e;
    } finally {
      set({ isLoading: false });
    }
  },

  // ── Delete family (owner only, cleans all 3 collections) ─
  deleteFamily: async (familyId, requesterId, ownerId) => {
    set({ isLoading: true, error: null });
    try {
      await familyService.deleteFamily(familyId, requesterId, ownerId);
    } catch (e: any) {
      set({ error: e.message });
      throw e;
    } finally {
      set({ isLoading: false });
    }
  },

  clearError: () => set({ error: null }),
}));

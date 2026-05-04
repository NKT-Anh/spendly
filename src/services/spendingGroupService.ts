// ============================================================
// SPENDLY - SpendingGroup Service (Production Realtime & Sync)
// ============================================================
import {
    arrayUnion,
    collection,
    doc,
    getDocs,
    increment,
    limit,
    onSnapshot,
    orderBy,
    query,
    runTransaction,
    where,
    writeBatch
} from 'firebase/firestore';
import {
    MemberQuota,
    SharedWallet,
    SpendingGroup,
    SpendingGroupActivityLog,
    SpendingGroupMember,
    SpendingGroupTransaction
} from '../types';
import { db } from './firebase';

const SG_COL = 'spending_groups';
const TX_COL = 'spending_group_transactions';
const WALLET_COL = 'shared_wallets';
const QUOTA_COL = 'member_quotas';
const GOAL_COL = 'spending_group_goals';

export const spendingGroupService = {

  // --- 1. SPENDING GROUP CRUDS ---
  createSpendingGroup: async (adminId: string, adminName: string, name: string) => {
    const sgRef = doc(collection(db, SG_COL));
    const now = Date.now();

    const newSG: SpendingGroup = {
      id: sgRef.id,
      name: name.trim(),
      adminId,
      memberIds: [adminId],
      members: [{
        userId: adminId,
        role: 'admin',
        status: 'active',
        name: adminName,
        joinedAt: now
      }],
      createdAt: now,
      updatedAt: now,
    };

    await runTransaction(db, async (transaction) => {
      transaction.set(sgRef, newSG);
      // Log activity
      const logRef = doc(collection(db, `${SG_COL}/${sgRef.id}/logs`));
      transaction.set(logRef, {
        id: logRef.id,
        spendingGroupId: sgRef.id,
        timestamp: now,
        userId: adminId,
        userName: adminName,
        action: 'create',
        targetType: 'group',
        targetName: name,
        content: `Đã tạo nhóm chi tiêu "${name}"`
      });
    });

    return newSG;
  },

  // Tìm user qua email để mời
  findUserByEmail: async (email: string) => {
    const q = query(collection(db, 'users'), where('email', '==', email.toLowerCase()), limit(1));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const data = snap.docs[0].data();
    return { uid: snap.docs[0].id, name: data.name };
  },

  // Tìm nhóm theo tên chính xác để xin tham gia
  findGroupByName: async (name: string): Promise<SpendingGroup | null> => {
    const q = query(collection(db, SG_COL), where('name', '==', name.trim()), limit(1));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    return { id: snap.docs[0].id, ...snap.docs[0].data() } as SpendingGroup;
  },

  // Xin tham gia nhóm - gửi yêu cầu chờ Admin duyệt
  requestToJoin: async (spendingGroupId: string, userId: string, userName: string) => {
    const sgRef = doc(db, SG_COL, spendingGroupId);
    const now = Date.now();

    await runTransaction(db, async (transaction) => {
      const snap = await transaction.get(sgRef);
      if (!snap.exists()) throw new Error('Nh\u00f3m kh\u00f4ng t\u1ed3n t\u1ea1i');
      const data = snap.data() as SpendingGroup;

      // Kiểm tra đã là thành viên chưa
      if (data.memberIds.includes(userId)) throw new Error('B\u1ea1n \u0111\u00e3 l\u00e0 th\u00e0nh vi\u00ean c\u1ee7a nh\u00f3m n\u00e0y');
      if (data.members.some(m => m.userId === userId)) throw new Error('Y\u00eau c\u1ea7u c\u1ee7a b\u1ea1n \u0111ang ch\u1edd duy\u1ec7t');

      const newMember: SpendingGroupMember = {
        userId,
        name: userName,
        role: 'member',
        status: 'pending',
        joinedAt: now,
      };

      transaction.update(sgRef, {
        members: arrayUnion(newMember),
        updatedAt: now
      });

      // Log
      const logRef = doc(collection(db, `${SG_COL}/${spendingGroupId}/logs`));
      transaction.set(logRef, {
        id: logRef.id,
        spendingGroupId,
        timestamp: now,
        userId,
        userName,
        action: 'invite',
        targetType: 'member',
        targetName: userName,
        content: `${userName} \u0111\u00e3 g\u1eedi y\u00eau c\u1ea7u tham gia nh\u00f3m`
      });
    });
  },

  inviteMember: async (spendingGroupId: string, adminId: string, adminName: string, targetUser: { uid: string, name: string, email: string }) => {
    const sgRef = doc(db, SG_COL, spendingGroupId);
    const now = Date.now();

    const newMember: SpendingGroupMember = {
      userId: targetUser.uid,
      name: targetUser.name,
      email: targetUser.email,
      role: 'member',
      status: 'pending', // Mặc định là chờ duyệt
      joinedAt: now,
    };

    await runTransaction(db, async (transaction) => {
      transaction.update(sgRef, {
        members: arrayUnion(newMember),
        updatedAt: now
      });
      // Log activity
      const logRef = doc(collection(db, `${SG_COL}/${spendingGroupId}/logs`));
      transaction.set(logRef, {
        id: logRef.id,
        spendingGroupId,
        timestamp: now,
        userId: adminId,
        userName: adminName,
        action: 'invite',
        targetType: 'member',
        targetName: targetUser.name,
        content: `Đã mời ${targetUser.name} vào nhóm`
      });
    });
    return newMember;
  },

  respondToInvite: async (spendingGroupId: string, userId: string, action: 'accept' | 'reject') => {
    const sgRef = doc(db, SG_COL, spendingGroupId);
    const now = Date.now();

    await runTransaction(db, async (transaction) => {
      const snap = await transaction.get(sgRef);
      if (!snap.exists()) throw new Error('Nhóm không tồn tại');

      const data = snap.data() as SpendingGroup;
      const memberIndex = data.members.findIndex(m => m.userId === userId);
      if (memberIndex === -1) throw new Error('Thành viên không tồn tại trong danh sách chờ');

      let updatedMembers = [...data.members];
      let updatedMemberIds = [...data.memberIds];

      if (action === 'accept') {
        updatedMembers[memberIndex] = { ...updatedMembers[memberIndex], status: 'active', joinedAt: now };
        if (!updatedMemberIds.includes(userId)) updatedMemberIds.push(userId);
      } else {
        updatedMembers.splice(memberIndex, 1);
        // memberId should not be in there anyway if pending, but just in case
        updatedMemberIds = updatedMemberIds.filter(id => id !== userId);
      }

      transaction.update(sgRef, {
        members: updatedMembers,
        memberIds: updatedMemberIds,
        updatedAt: now
      });

      // Log activity
      const logRef = doc(collection(db, `${SG_COL}/${spendingGroupId}/logs`));
      transaction.set(logRef, {
        id: logRef.id,
        spendingGroupId,
        timestamp: now,
        userId: userId,
        userName: updatedMembers[memberIndex]?.name || 'User',
        action: action === 'accept' ? 'join' : 'leave',
        targetType: 'member',
        targetName: 'Chính mình',
        content: action === 'accept' ? 'Đã tham gia nhóm' : 'Đã từ chối lời mời'
      });
    });
  },

  removeMember: async (spendingGroupId: string, adminId: string, adminName: string, targetUserId: string, targetName: string) => {
    const sgRef = doc(db, SG_COL, spendingGroupId);
    const now = Date.now();

    await runTransaction(db, async (transaction) => {
      const snap = await transaction.get(sgRef);
      const data = snap.data() as SpendingGroup;

      const updatedMembers = data.members.filter(m => m.userId !== targetUserId);
      const updatedMemberIds = data.memberIds.filter(id => id !== targetUserId);

      transaction.update(sgRef, {
        members: updatedMembers,
        memberIds: updatedMemberIds,
        updatedAt: now
      });

      // Log activity
      const logRef = doc(collection(db, `${SG_COL}/${spendingGroupId}/logs`));
      transaction.set(logRef, {
        id: logRef.id,
        spendingGroupId,
        timestamp: now,
        userId: adminId,
        userName: adminName,
        action: 'delete',
        targetType: 'member',
        targetName: targetName,
        content: `Đã xóa thành viên ${targetName} khỏi nhóm`
      });
    });
  },

  // --- 2. WALLET CRUDS ---
  createSharedWallet: async (data: Omit<SharedWallet, 'id' | 'createdAt' | 'updatedAt'>, userName: string) => {
    const walletRef = doc(collection(db, WALLET_COL));
    const now = Date.now();
    const newWallet: SharedWallet = {
      ...data,
      id: walletRef.id,
      createdAt: now,
      updatedAt: now,
    };

    await runTransaction(db, async (transaction) => {
      transaction.set(walletRef, newWallet);
      // Log
      const logRef = doc(collection(db, `${SG_COL}/${data.spendingGroupId}/logs`));
      transaction.set(logRef, {
        id: logRef.id,
        spendingGroupId: data.spendingGroupId,
        timestamp: now,
        userId: data.createdBy,
        userName,
        action: 'create',
        targetType: 'wallet',
        targetName: data.name,
        content: `Đã tạo ví mới: ${data.name}`
      });
    });
    return newWallet;
  },

  deleteSharedWallet: async (spendingGroupId: string, walletId: string, walletName: string, userId: string, userName: string) => {
    const walletRef = doc(db, WALLET_COL, walletId);
    const now = Date.now();

    await runTransaction(db, async (transaction) => {
      transaction.delete(walletRef);
      // Log
      const logRef = doc(collection(db, `${SG_COL}/${spendingGroupId}/logs`));
      transaction.set(logRef, {
        id: logRef.id,
        spendingGroupId,
        timestamp: now,
        userId,
        userName,
        action: 'delete',
        targetType: 'wallet',
        targetName: walletName,
        content: `Đã xóa ví: ${walletName}`
      });
    });
  },

  // --- 3. TRANSACTION CRUDS (Atomic) ---
  addGroupTransaction: async (txData: Omit<SpendingGroupTransaction, 'id' | 'timestamp'>) => {
    const batch = writeBatch(db);
    const txRef = doc(collection(db, TX_COL));
    const walletRef = doc(db, WALLET_COL, txData.sharedWalletId);

    const now = Date.now();
    const balanceDelta = txData.type === 'income' ? txData.amount : -txData.amount;

    batch.set(txRef, { ...txData, id: txRef.id, timestamp: now });
    batch.update(walletRef, {
      balance: increment(balanceDelta),
      updatedAt: now
    });

    await batch.commit();
    return { id: txRef.id, ...txData, timestamp: now };
  },

  // --- 4. REALTIME SUBSCRIBERS (onSnapshot) ---

  // A. Lắng nghe các nhóm chi tiêu mình tham gia
  subscribeMyGroups: (userId: string, onUpdate: (groups: SpendingGroup[]) => void) => {
    const q = query(
      collection(db, SG_COL),
      where('memberIds', 'array-contains', userId),
      limit(50)
    );
    return onSnapshot(q, (snapshot) => {
      const groups = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as SpendingGroup));
      onUpdate(groups);
    }, (error) => console.error('[Sync] subscribeMyGroups error:', error));
  },

  // B. Lắng nghe Wallet chung
  subscribeSharedWallets: (spendingGroupId: string, onUpdate: (wallets: SharedWallet[]) => void) => {
    const q = query(collection(db, WALLET_COL), where('spendingGroupId', '==', spendingGroupId));
    return onSnapshot(q, (snapshot) => {
      const wallets = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as SharedWallet));
      onUpdate(wallets);
    });
  },

  // C. Lắng nghe Transaction của nhóm (theo tháng)
  subscribeGroupTransactions: (spendingGroupId: string, month: string, onUpdate: (txs: SpendingGroupTransaction[]) => void) => {
    const q = query(
      collection(db, TX_COL),
      where('spendingGroupId', '==', spendingGroupId),
      where('month', '==', month),
      orderBy('timestamp', 'desc')
    );
    return onSnapshot(q, (snapshot) => {
      const txs = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as SpendingGroupTransaction));
      onUpdate(txs);
    });
  },

  // D. Lắng nghe Quota chung
  subscribeQuotas: (spendingGroupId: string, onUpdate: (quotas: MemberQuota[]) => void) => {
    const q = query(
      collection(db, QUOTA_COL),
      where('spendingGroupId', '==', spendingGroupId)
    );
    return onSnapshot(q, (snapshot) => {
      const quotas = snapshot.docs.map(d => d.data() as MemberQuota);
      onUpdate(quotas);
    });
  },

  // E. Lắng nghe Nhật ký hoạt động
  subscribeActivityLogs: (spendingGroupId: string, onUpdate: (logs: SpendingGroupActivityLog[]) => void) => {
    const q = query(
      collection(db, `${SG_COL}/${spendingGroupId}/logs`),
      orderBy('timestamp', 'desc'),
      limit(50)
    );
    return onSnapshot(q, (snapshot) => {
      const logs = snapshot.docs.map(d => d.data() as SpendingGroupActivityLog);
      onUpdate(logs);
    });
  },

  // Set quota
  setMemberQuota: async (data: MemberQuota, adminId: string, adminName: string, targetName: string) => {
    const docId = `${data.spendingGroupId}_${data.userId}`;
    const qRef = doc(db, QUOTA_COL, docId);
    const now = Date.now();

    await runTransaction(db, async (transaction) => {
      transaction.set(qRef, { ...data, updatedAt: now });
      // Log
      const logRef = doc(collection(db, `${SG_COL}/${data.spendingGroupId}/logs`));
      transaction.set(logRef, {
        id: logRef.id,
        spendingGroupId: data.spendingGroupId,
        timestamp: now,
        userId: adminId,
        userName: adminName,
        action: 'update',
        targetType: 'quota',
        targetName: targetName,
        content: `Đã thiết lập hạn mức ${data.limitAmount.toLocaleString()}đ cho ${targetName}`
      });
    });
  }
};
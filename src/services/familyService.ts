// ============================================================
// SPENDLY - Family Expense Group Service
// Pure Firestore layer — no business logic
// ============================================================
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  getDoc,
  onSnapshot,
  query,
  orderBy,
  limit,
  updateDoc,
  where,
  writeBatch,
  Unsubscribe,
} from 'firebase/firestore';
import dayjs from 'dayjs';
import { db } from './firebase';
import type { Family, FamilyMember, FamilyTransaction } from '../types';

// ─── Collection refs ────────────────────────────────────────
const familiesCol = () => collection(db, 'families');
const membersCol = () => collection(db, 'familyMembers');
const txCol = () => collection(db, 'familyTransactions');

// ─── Helpers ────────────────────────────────────────────────

/** Generate a random 6-char uppercase alphanumeric code */
const randomCode = (): string => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no ambiguous chars
  return Array.from({ length: 6 }, () =>
    chars.charAt(Math.floor(Math.random() * chars.length))
  ).join('');
};

/** Check if an inviteCode already exists in Firestore */
const isCodeTaken = async (code: string): Promise<boolean> => {
  const snap = await getDocs(
    query(familiesCol(), where('inviteCode', '==', code))
  );
  return !snap.empty;
};

/** Generate a unique inviteCode with collision retry */
const generateUniqueCode = async (): Promise<string> => {
  let code = randomCode();
  let tries = 0;
  while (await isCodeTaken(code)) {
    code = randomCode();
    if (++tries > 10) throw new Error('Could not generate unique code');
  }
  return code;
};

// ─── Create Family ───────────────────────────────────────────

export const createFamily = async (
  name: string,
  userId: string,
  userName: string,
): Promise<Family> => {
  const inviteCode = await generateUniqueCode();
  const now = Date.now();

  const familyRef = await addDoc(familiesCol(), {
    name,
    ownerId: userId,
    ownerName: userName,
    inviteCode,
    createdAt: now,
  });

  // Owner is immediately an active member
  await addDoc(membersCol(), {
    familyId: familyRef.id,
    userId,
    userName,
    role: 'owner',
    status: 'active',
    joinedAt: now,
  });

  return {
    id: familyRef.id,
    name,
    ownerId: userId,
    ownerName: userName,
    inviteCode,
    createdAt: now,
  };
};

// ─── Join Family ─────────────────────────────────────────────

export const joinFamily = async (
  inviteCode: string,
  userId: string,
  userName: string,
): Promise<{ family: Family; member: FamilyMember }> => {
  const code = inviteCode.trim().toUpperCase();

  // Find the family by inviteCode
  const snap = await getDocs(
    query(familiesCol(), where('inviteCode', '==', code))
  );
  if (snap.empty) throw new Error('Mã mời không tồn tại. Kiểm tra lại mã.');

  const familyDoc = snap.docs[0];
  const family = { id: familyDoc.id, ...familyDoc.data() } as Family;

  // Check if already a member
  const existSnap = await getDocs(
    query(membersCol(),
      where('familyId', '==', family.id),
      where('userId', '==', userId)
    )
  );
  if (!existSnap.empty) {
    const status = existSnap.docs[0].data().status;
    if (status === 'active') throw new Error('Bạn đã là thành viên của nhóm này.');
    if (status === 'pending') throw new Error('Yêu cầu của bạn đang chờ xét duyệt.');
  }

  const now = Date.now();
  const memberRef = await addDoc(membersCol(), {
    familyId: family.id,
    userId,
    userName,
    role: 'member',
    status: 'pending',
    joinedAt: now,
  });

  const member: FamilyMember = {
    id: memberRef.id,
    familyId: family.id,
    userId,
    userName,
    role: 'member',
    status: 'pending',
    joinedAt: now,
  };

  return { family, member };
};

// ─── Invite Member by Email ───────────────────────────────────

export const inviteMemberByEmail = async (
  familyId: string,
  email: string,
): Promise<void> => {
  const emailLower = email.toLowerCase().trim();

  // 1. Find user by email
  const userSnap = await getDocs(
    query(collection(db, 'users'), where('email', '==', emailLower), limit(1))
  );
  if (userSnap.empty) {
    throw new Error('Không tìm thấy người dùng với email này.');
  }

  const userDoc = userSnap.docs[0];
  const userId = userDoc.id;
  const userName = userDoc.data().name || 'Thành viên';

  // 2. Check if already in group
  const existSnap = await getDocs(
    query(membersCol(),
      where('familyId', '==', familyId),
      where('userId', '==', userId)
    )
  );
  if (!existSnap.empty) {
    throw new Error('Người dùng này đã có trong nhóm hoặc đang chờ duyệt.');
  }

  // 3. Add as pending member
  await addDoc(membersCol(), {
    familyId,
    userId,
    userName,
    role: 'member',
    status: 'pending',
    joinedAt: Date.now(),
  });
};

// ─── Get Families For User (2-step, no memberIds[]) ──────────

export const getFamiliesForUser = async (
  userId: string,
): Promise<{ family: Family; myStatus: 'active' | 'pending'; myRole: 'owner' | 'member' }[]> => {
  // Step 1: find all familyMembers for this user
  const memberSnap = await getDocs(
    query(membersCol(), where('userId', '==', userId))
  );
  if (memberSnap.empty) return [];

  // Step 2: fetch each family
  const results = await Promise.all(
    memberSnap.docs.map(async (mDoc) => {
      const mData = mDoc.data() as Omit<FamilyMember, 'id'>;
      const fDoc = await getDoc(doc(familiesCol(), mData.familyId));
      if (!fDoc.exists()) return null;
      return {
        family: { id: fDoc.id, ...fDoc.data() } as Family,
        myStatus: mData.status as 'active' | 'pending',
        myRole: mData.role as 'owner' | 'member',
      };
    })
  );

  return results.filter(Boolean) as { family: Family; myStatus: 'active' | 'pending'; myRole: 'owner' | 'member' }[];
};

// ─── Approve / Reject Request ────────────────────────────────

export const approveRequest = async (memberId: string): Promise<void> => {
  await updateDoc(doc(membersCol(), memberId), { status: 'active' });
};

export const rejectRequest = async (memberId: string): Promise<void> => {
  await deleteDoc(doc(membersCol(), memberId));
};

// ─── Remove Member ───────────────────────────────────────────

export const removeMember = async (memberId: string): Promise<void> => {
  await deleteDoc(doc(membersCol(), memberId));
};

// ─── Add Transaction ─────────────────────────────────────────

export const addFamilyTransaction = async (
  payload: Omit<FamilyTransaction, 'id'>
): Promise<FamilyTransaction> => {
  const ref = await addDoc(txCol(), payload);
  return { id: ref.id, ...payload };
};

// ─── Update Transaction ──────────────────────────────────────

export const updateFamilyTransaction = async (
  txId: string,
  updates: Partial<Pick<FamilyTransaction, 'type' | 'amount' | 'category' | 'note'>>,
): Promise<void> => {
  await updateDoc(doc(txCol(), txId), updates);
};

// ─── Delete Transaction ──────────────────────────────────────

export const deleteFamilyTransaction = async (txId: string): Promise<void> => {
  await deleteDoc(doc(txCol(), txId));
};

// ─── Real-time Listeners ─────────────────────────────────────

export const onFamilyMembers = (
  familyId: string,
  callback: (members: FamilyMember[]) => void,
): Unsubscribe => {
  return onSnapshot(
    query(membersCol(), where('familyId', '==', familyId)),
    (snap) => {
      callback(
        snap.docs.map((d) => ({ id: d.id, ...d.data() } as FamilyMember))
      );
    }
  );
};

export const onFamilyTransactions = (
  familyId: string,
  callback: (txs: FamilyTransaction[]) => void,
): Unsubscribe => {
  return onSnapshot(
    query(
      txCol(),
      where('familyId', '==', familyId),
      orderBy('createdAt', 'desc'),
      limit(100)    // cap to prevent heavy client computation
    ),
    (snap) => {
      callback(
        snap.docs.map((d) => ({ id: d.id, ...d.data() } as FamilyTransaction))
      );
    }
  );
};

// ─── Get Family (single) ─────────────────────────────────────

export const getFamily = async (familyId: string): Promise<Family | null> => {
  const snap = await getDoc(doc(familiesCol(), familyId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as Family;
};

// ─── Delete Family (full cleanup) ────────────────────────────

export const deleteFamily = async (
  familyId: string,
  requesterId: string,
  ownerId: string,
): Promise<void> => {
  if (requesterId !== ownerId) {
    throw new Error('Chỉ chủ nhóm mới có thể xóa nhóm.');
  }

  const batch = writeBatch(db);

  // Delete family doc
  batch.delete(doc(familiesCol(), familyId));

  // Delete all members
  const memberSnap = await getDocs(
    query(membersCol(), where('familyId', '==', familyId))
  );
  memberSnap.docs.forEach((d) => batch.delete(d.ref));

  // Delete all transactions
  const txSnap = await getDocs(
    query(txCol(), where('familyId', '==', familyId))
  );
  txSnap.docs.forEach((d) => batch.delete(d.ref));

  await batch.commit();
};

// ─── Family categories (Family-specific simple list) ─────────
export const FAMILY_CATEGORIES = [
  { id: 'food',          label: 'Ăn uống',    icon: 'food-fork-drink',   color: '#F59E0B' },
  { id: 'transport',     label: 'Di chuyển',  icon: 'car',               color: '#3B82F6' },
  { id: 'shopping',      label: 'Mua sắm',    icon: 'shopping',          color: '#EC4899' },
  { id: 'bills',         label: 'Hóa đơn',    icon: 'flash',             color: '#F97316' },
  { id: 'health',        label: 'Sức khỏe',   icon: 'pill',              color: '#10B981' },
  { id: 'education',     label: 'Học tập',    icon: 'book-open',         color: '#06B6D4' },
  { id: 'family',        label: 'Gia đình',   icon: 'home-heart',        color: '#8B5CF6' },
  { id: 'salary',        label: 'Lương',      icon: 'briefcase',         color: '#22C55E' },
  { id: 'contribution',  label: 'Đóng góp',   icon: 'hand-coin',         color: '#14B8A6' },
  { id: 'other',         label: 'Khác',       icon: 'dots-horizontal',   color: '#94A3B8' },
] as const;

export type FamilyCategoryId = typeof FAMILY_CATEGORIES[number]['id'];

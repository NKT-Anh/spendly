// ============================================================
// SPENDLY - Complete Type Definitions v2
// Schema chuẩn senior - Firestore denormalized
// ============================================================
import type { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

// --- User ---
export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  spendingGroupId?: string;
  createdAt: number;
  updatedAt: number;
}
// interface SpendingGroup {
//   id: string;
//   name: string;
//   avatar?: string;
//   adminId: string; // ID của chủ nhóm
//   memberIds: string[]; // [uid1, uid2] -> Dùng để query nhanh "Nhóm của tôi"
//   members: {
//     userId: string;
//     role: 'admin' | 'member';
//     name: string;
//     avatar?: string;
//     joinedAt: number;
//   }[];
//   createdAt: number;
// }
// --- Category ---
export type CategoryId =
  | 'food'
  | 'transport'
  | 'shopping'
  | 'entertainment'
  | 'health'
  | 'education'
  | 'bills'
  | 'salary'
  | 'freelance'
  | 'investment'
  | 'other';

export interface Category {
  id: CategoryId;
  name: string;
  icon: ComponentProps<typeof MaterialCommunityIcons>['name'];
  type: TransactionType;
  color: string; // local only (UI), not persisted in Firestore
}

// --- Transaction (DENORMALIZED — chuẩn Firestore) ---
export type TransactionType = 'expense' | 'income';

export interface Transaction {
  id: string;
  userId: string;
  spendingGroupId?: string;

  amount: number;
  type: TransactionType;

  // Denormalized category (tránh join)
  categoryId: CategoryId;
  categoryName: string;

  note: string;

  // Date fields tách để query nhanh (QUAN TRỌNG)
  date: string;   // "2026-03-30"
  month: string;  // "2026-03"
  year: string;   // "2026"
  timestamp: number;

  // Denormalized wallet (tránh join)
  walletId: string;
  walletName: string;

  imageUrl?: string;

  location?: {
    lat: number;
    lng: number;
  };

  createdAt: number;
  updatedAt: number;
}

export interface TransactionGroup {
  date: string;
  transactions: Transaction[];
  totalExpense: number;
  totalIncome: number;
}

// --- Wallet ---
export type WalletType = 'cash' | 'bank' | 'saving' | 'e-wallet' | 'credit-card' | 'debit-card';

export interface Wallet {
  id: string;
  userId: string;
  name: string;
  type: WalletType;
  balance: number;
  color: string;
  icon: string;
  createdAt: number;
  updatedAt: number;
}

// --- SpendingGroup ---
export type SpendingGroupRole = 'admin' | 'member';
export type InviteStatus = 'pending' | 'accepted' | 'rejected';
export type InviteChannel = 'email' | 'phone' | 'link';

export interface SpendingGroupMember {
  userId: string;
  role: SpendingGroupRole;
  status: 'active' | 'pending'; // Trạng thái thành viên
  name?: string;
  email?: string;
  joinedAt?: number;
}

export interface SpendingGroupInvite {
  id: string;
  spendingGroupId: string;
  invitedByUserId: string;
  target: string;
  channel: InviteChannel;
  role: SpendingGroupRole;
  status: InviteStatus;
  createdAt: number;
}

export interface MemberQuota {
  spendingGroupId: string;
  userId: string;
  scope: 'member' | 'group';
  limitAmount: number;
  period: 'week' | 'month';
  updatedAt: number;
}

export interface SharedWallet {
  id: string;
  spendingGroupId: string;
  name: string;
  type: WalletType;
  balance: number;
  createdBy: string;
  createdAt: number;
  updatedAt: number;
}
export interface SpendingGroup {
  id: string;
  name: string;
  avatar?: string;
  description?: string; // Thêm mô tả nhóm
  adminId: string;
  memberIds: string[];
  members: SpendingGroupMember[]; // Sử dụng luôn interface SpendingGroupMember đã định nghĩa
  createdAt: number;
  updatedAt: number;
}

export interface SpendingGroupTransaction {
  id: string;
  spendingGroupId: string;
  sharedWalletId: string;
  performedBy: string;
  performerName: string;
  type: TransactionType;
  amount: number;
  categoryId: CategoryId;
  categoryName: string;
  note: string;
  date: string;
  month: string;
  year: string;
  timestamp: number;
  isPersonal?: boolean;
  isOfflinePending?: boolean;
}

export interface SpendingGroupGoal {
  id: string;
  spendingGroupId: string;
  title: string;
  targetAmount: number;
  deadline: string;
  type: 'saving' | 'expense-cap';
  createdBy: string;
  createdAt: number;
}

export interface SpendingGroupAlert {
  id: string;
  spendingGroupId: string;
  type: 'transaction' | 'quota' | 'bill' | 'goal';
  message: string;
  severity: 'info' | 'warning' | 'critical';
  createdAt: number;
}

export interface SpendingGroupActivityLog {
  id: string;
  spendingGroupId: string;
  timestamp: number;
  userId: string;
  userName: string;
  action: 'create' | 'update' | 'delete' | 'invite' | 'join' | 'leave';
  targetType: 'group' | 'member' | 'wallet' | 'transaction' | 'quota' | 'goal';
  targetName: string; // Tên ví, tên thành viên, v.v.
  content: string;    // "Đã tạo ví Quỹ chung", "Đã mời user@gmail.com"
}

export interface SpendingGroupStats {
  totalIncome: number;
  totalExpense: number;
  balance: number;
  byMember: { userId: string; name: string; income: number; expense: number }[];
  byCategory: { categoryId: CategoryId; name: string; amount: number }[];
  byWallet: { walletId: string; walletName: string; income: number; expense: number; balance: number }[];
  goals: { id: string; title: string; targetAmount: number; currentAmount: number; progressPercent: number }[];
}

// --- Goal ---
export interface Goal {
  id: string;
  userId: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string; // "2026-06-01"
  createdAt: number;
}

// --- Subscription ---
export type BillingCycle = 'monthly' | 'yearly' | 'weekly';

export interface Subscription {
  id: string;
  userId: string;
  name: string;
  amount: number;
  billingCycle: BillingCycle;
  nextBillingDate: string; // "2026-04-01"
  createdAt: number;
}

// --- UserStats (pre-calculated, tránh heavy query) ---
export interface UserStats {
  userId: string;
  monthlyExpense: Record<string, number>; // "2026-03" -> 5000000
  monthlyIncome: Record<string, number>;
  updatedAt: number;
}

// --- AI Insight (Phase 3) ---
export interface Insight {
  id: string;
  userId: string;
  message: string;
  type: 'warning' | 'tip' | 'info';
  createdAt: number;
}

// --- Calendar ---
export interface CalendarDay {
  date: string;
  isToday: boolean;
  isFuture: boolean;
  isCurrentMonth: boolean;
  totalExpense: number;
  totalIncome: number;
  hasTransactions: boolean;
}

// --- Form ---
export interface AddTransactionForm {
  amount: string;
  type: TransactionType;
  categoryId: CategoryId;
  note: string;
  date: string;        // "YYYY-MM-DD"
  walletId: string;
  walletName: string;
  imageUri?: string;
}

// --- Firestore Query Filters ---
export interface TransactionFilter {
  userId?: string;
  spendingGroupId?: string;
  date?: string;   // exact day
  month?: string;  // "2026-03"
  year?: string;   // "2026"
}

// --- Reports / Statistics ---
export type ReportPeriod = 'day' | 'week' | 'month' | 'year';

export interface PeriodSummary {
  income: number;
  expense: number;
  balance: number;
}

export interface PeriodComparison {
  period: ReportPeriod;
  current: PeriodSummary;
  previous: PeriodSummary;
  incomeDelta: number;
  expenseDelta: number;
  balanceDelta: number;
}

export interface PieSliceDatum {
  x: string;
  y: number;
  color: string;
}

export interface TrendDatum {
  label: string;
  income: number;
  expense: number;
}

export interface ReportStatistics {
  comparison: PeriodComparison;
  trend: TrendDatum[];
  expensePie: PieSliceDatum[];
  incomePie: PieSliceDatum[];
}

// ============================================================
// FAMILY EXPENSE GROUP — Types
// ============================================================

export interface Family {
  id: string;
  name: string;
  ownerId: string;
  ownerName: string;
  inviteCode: string;   // 6-char unique uppercase alphanumeric
  createdAt: number;
}

export interface FamilyMember {
  id: string;           // Firestore doc id
  familyId: string;
  userId: string;
  userName: string;
  role: 'owner' | 'member';
  status: 'active' | 'pending';
  joinedAt: number;
}

export interface FamilyTransaction {
  id: string;
  familyId: string;
  userId: string;
  userName: string;
  type: 'income' | 'expense';   // explicit — never infer from sign
  amount: number;               // always positive
  category: string;             // simple Vietnamese label
  note: string;
  date: string;                 // "YYYY-MM-DD"
  month: string;                // "YYYY-MM"
  createdAt: number;
}

export interface FamilyStats {
  balance: number;
  totalIncome: number;
  totalExpense: number;
  myExpense: number;
  myIncomePercent: number;
  byMember: {
    userId: string;
    userName: string;
    income: number;
    expense: number;
  }[];
  byCategory: {
    category: string;
    amount: number;
    percent: number;
  }[];
}

// ============================================================
// SPENDLY - useFamilyDetail Hook
// Real-time members + transactions + computed FamilyStats
// ============================================================
import { useEffect, useMemo, useState } from 'react';
import {
  getFamily,
  onFamilyMembers,
  onFamilyTransactions,
} from '../services/familyService';
import type { Family, FamilyMember, FamilyStats, FamilyTransaction } from '../types';

interface UseFamilyDetailResult {
  family: Family | null;
  members: FamilyMember[];
  transactions: FamilyTransaction[];
  stats: FamilyStats;
  isOwner: boolean;
  myMember: FamilyMember | null;
  loading: boolean;
}

const EMPTY_STATS: FamilyStats = {
  balance: 0,
  totalIncome: 0,
  totalExpense: 0,
  myExpense: 0,
  myIncomePercent: 0,
  byMember: [],
  byCategory: [],
};

/** Compute FamilyStats from a capped transaction list (client-side) */
const computeStats = (
  txs: FamilyTransaction[],
  userId: string,
): FamilyStats => {
  if (txs.length === 0) return EMPTY_STATS;

  let totalIncome = 0;
  let totalExpense = 0;
  let myExpense = 0;

  const memberMap: Record<string, { userName: string; income: number; expense: number }> = {};
  const categoryMap: Record<string, number> = {};

  for (const tx of txs) {
    const isIncome = tx.type === 'income';
    const signed = isIncome ? tx.amount : tx.amount;

    if (isIncome) totalIncome += tx.amount;
    else totalExpense += tx.amount;

    if (!isIncome && tx.userId === userId) myExpense += tx.amount;

    // per-member
    if (!memberMap[tx.userId]) {
      memberMap[tx.userId] = { userName: tx.userName, income: 0, expense: 0 };
    }
    if (isIncome) memberMap[tx.userId].income += tx.amount;
    else memberMap[tx.userId].expense += tx.amount;

    // per-category (expense only for category breakdown)
    if (!isIncome) {
      categoryMap[tx.category] = (categoryMap[tx.category] ?? 0) + tx.amount;
    }
  }

  const balance = totalIncome - totalExpense;

  const byMember = Object.entries(memberMap).map(([uid, v]) => ({
    userId: uid,
    userName: v.userName,
    income: v.income,
    expense: v.expense,
  }));

  const byCategory = Object.entries(categoryMap)
    .map(([category, amount]) => ({
      category,
      amount,
      percent: totalExpense > 0 ? Math.round((amount / totalExpense) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  const myIncomePercent =
    totalIncome > 0
      ? Math.round(
          ((memberMap[userId]?.income ?? 0) / totalIncome) * 100
        )
      : 0;

  return {
    balance,
    totalIncome,
    totalExpense,
    myExpense,
    myIncomePercent,
    byMember,
    byCategory,
  };
};

export const useFamilyDetail = (
  familyId: string | undefined,
  userId: string | undefined,
): UseFamilyDetailResult => {
  const [family, setFamily] = useState<Family | null>(null);
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [transactions, setTransactions] = useState<FamilyTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch family doc once
  useEffect(() => {
    if (!familyId) return;
    setLoading(true);
    getFamily(familyId)
      .then(setFamily)
      .finally(() => setLoading(false));
  }, [familyId]);

  // Real-time members
  useEffect(() => {
    if (!familyId) return;
    const unsub = onFamilyMembers(familyId, setMembers);
    return () => unsub();
  }, [familyId]);

  // Real-time transactions (capped at 100)
  useEffect(() => {
    if (!familyId) return;
    const unsub = onFamilyTransactions(familyId, setTransactions);
    return () => unsub();
  }, [familyId]);

  const myMember = useMemo(
    () => members.find((m) => m.userId === userId) ?? null,
    [members, userId]
  );

  const isOwner = myMember?.role === 'owner';

  const stats = useMemo(
    () => computeStats(transactions, userId ?? ''),
    [transactions, userId]
  );

  return { family, members, transactions, stats, isOwner, myMember, loading };
};

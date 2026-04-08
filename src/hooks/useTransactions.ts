// ============================================================
// SPENDLY - useTransactions Hook
// ============================================================
import { useEffect } from 'react';
import { AuthStore, useAuthStore } from '../store/authStore';
import { useTransactionStore } from '../store/transactionStore';

export const useTransactions = () => {
  const user = useAuthStore((s: AuthStore) => s.user);
  const {
    transactions,
    groupedByDate,
    isLoading,
    error,
    totalExpenseThisMonth,
    totalIncomeThisMonth,
    fetchTransactions,
    fetchByMonth,
    updateTransaction,
    deleteTransaction,
  } = useTransactionStore();

  useEffect(() => {
    if (user?.id) {
      fetchTransactions(user.id);
    }
  }, [user?.id, fetchTransactions]);

  return {
    transactions,
    groupedByDate,
    isLoading,
    error,
    totalExpenseThisMonth,
    totalIncomeThisMonth,
    updateTransaction,
    deleteTransaction,
    fetchByMonth,
    refresh: () => user?.id && fetchTransactions(user.id),
  };
};

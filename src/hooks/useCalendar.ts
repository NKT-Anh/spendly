// ============================================================
// SPENDLY - useCalendar Hook
// Builds calendar grid, marks transaction days, blocks future
// ============================================================
import dayjs from 'dayjs';
import { useMemo, useState } from 'react';
import { TransactionStore, useTransactionStore } from '../store/transactionStore';
import { CalendarDay } from '../types';

export const useCalendar = () => {
  const [currentMonth, setCurrentMonth] = useState(dayjs());
  const transactions = useTransactionStore(
    (s: TransactionStore) => s.transactions
  );

  // Build expense/income map per day
  const dayMap = useMemo(() => {
    const map = new Map<string, { expense: number; income: number }>();
    for (const tx of transactions) {
      const existing = map.get(tx.date) ?? { expense: 0, income: 0 };
      if (tx.type === 'expense') existing.expense += tx.amount;
      else existing.income += tx.amount;
      map.set(tx.date, existing);
    }
    return map;
  }, [transactions]);

  // Build full calendar grid (6 rows × 7 cols)
  const calendarDays = useMemo((): CalendarDay[] => {
    const today = dayjs();
    const startOfMonth = currentMonth.startOf('month');
    const endOfMonth = currentMonth.endOf('month');

    // Start from Monday of the first week
    const startGrid = startOfMonth.startOf('week');
    // End on Sunday of the last week
    const endGrid = endOfMonth.endOf('week');

    const days: CalendarDay[] = [];
    let cursor = startGrid;

    while (cursor.isBefore(endGrid) || cursor.isSame(endGrid, 'day')) {
      const dateStr = cursor.format('YYYY-MM-DD');
      const data = dayMap.get(dateStr);
      days.push({
        date: dateStr,
        isToday: cursor.isSame(today, 'day'),
        isFuture: cursor.isAfter(today, 'day'),
        isCurrentMonth: cursor.month() === currentMonth.month(),
        totalExpense: data?.expense ?? 0,
        totalIncome: data?.income ?? 0,
        hasTransactions: !!data,
      });
      cursor = cursor.add(1, 'day');
    }

    return days;
  }, [currentMonth, dayMap]);

  const goToPrevMonth = () => setCurrentMonth((m) => m.subtract(1, 'month'));
  
  // Only allow going forward if not already at current month
  const goToNextMonth = () => {
    const nextMonth = currentMonth.add(1, 'month');
    if (!nextMonth.isAfter(dayjs(), 'month')) {
      setCurrentMonth(nextMonth);
    }
  };

  const canGoNext = currentMonth.isBefore(dayjs(), 'month');

  return {
    currentMonth,
    calendarDays,
    goToPrevMonth,
    goToNextMonth,
    canGoNext,
    monthLabel: currentMonth.format('MMMM YYYY'),
  };
};

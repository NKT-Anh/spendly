import dayjs from 'dayjs';
import { getCategoryById } from '../constants/categories';
import {
    PeriodSummary,
    PieSliceDatum,
    ReportPeriod,
    ReportStatistics,
    Transaction,
    TrendDatum,
} from '../types';

const toSummary = (transactions: Transaction[]): PeriodSummary => {
  let income = 0;
  let expense = 0;

  for (const tx of transactions) {
    if (tx.type === 'income') income += tx.amount;
    else expense += tx.amount;
  }

  return {
    income,
    expense,
    balance: income - expense,
  };
};

const getPeriodRange = (period: ReportPeriod, now: dayjs.Dayjs) => ({
  start: now.startOf(period),
  end: now.endOf(period),
});

const getPreviousPeriodRange = (period: ReportPeriod, now: dayjs.Dayjs) => {
  const current = getPeriodRange(period, now);
  const previousStart = current.start.subtract(1, period).startOf(period);
  const previousEnd = current.start.subtract(1, period).endOf(period);

  return { start: previousStart, end: previousEnd };
};

const filterByRange = (
  transactions: Transaction[],
  start: dayjs.Dayjs,
  end: dayjs.Dayjs
): Transaction[] => {
  const startMs = start.valueOf();
  const endMs = end.valueOf();
  return transactions.filter((tx) => tx.timestamp >= startMs && tx.timestamp <= endMs);
};

const getTrendConfig = (period: ReportPeriod) => {
  switch (period) {
    case 'day':
      return { points: 7, unit: 'day' as const, label: (d: dayjs.Dayjs) => d.format('DD/MM') };
    case 'week':
      return { points: 8, unit: 'week' as const, label: (d: dayjs.Dayjs) => d.format('DD/MM') };
    case 'month':
      return { points: 6, unit: 'month' as const, label: (d: dayjs.Dayjs) => d.format('MM/YY') };
    case 'year':
      return { points: 5, unit: 'year' as const, label: (d: dayjs.Dayjs) => d.format('YYYY') };
    default:
      return { points: 6, unit: 'month' as const, label: (d: dayjs.Dayjs) => d.format('MM/YY') };
  }
};

const buildTrend = (
  transactions: Transaction[],
  period: ReportPeriod,
  now: dayjs.Dayjs
): TrendDatum[] => {
  const config = getTrendConfig(period);
  const data: TrendDatum[] = [];

  for (let i = config.points - 1; i >= 0; i -= 1) {
    const bucketStart = now.subtract(i, config.unit).startOf(config.unit);
    const bucketEnd = bucketStart.endOf(config.unit);
    const summary = toSummary(filterByRange(transactions, bucketStart, bucketEnd));

    data.push({
      label: config.label(bucketStart),
      income: summary.income,
      expense: summary.expense,
    });
  }

  return data;
};

const buildExpensePie = (
  transactionsInPeriod: Transaction[]
): PieSliceDatum[] => {
  const expenseByCategory = new Map<string, { amount: number; color: string }>();

  for (const tx of transactionsInPeriod) {
    if (tx.type !== 'expense') continue;
    const category = getCategoryById(tx.categoryId);
    const current = expenseByCategory.get(tx.categoryName);

    if (current) {
      expenseByCategory.set(tx.categoryName, {
        amount: current.amount + tx.amount,
        color: current.color,
      });
      continue;
    }

    expenseByCategory.set(tx.categoryName, {
      amount: tx.amount,
      color: category.color,
    });
  }

  return Array.from(expenseByCategory.entries())
    .map(([name, values]) => ({
      x: name,
      y: values.amount,
      color: values.color,
    }))
    .sort((a, b) => b.y - a.y);
};

const buildIncomePie = (
  transactionsInPeriod: Transaction[]
): PieSliceDatum[] => {
  const incomeByCategory = new Map<string, { amount: number; color: string }>();

  for (const tx of transactionsInPeriod) {
    if (tx.type !== 'income') continue;
    const category = getCategoryById(tx.categoryId);
    const current = incomeByCategory.get(tx.categoryName);

    if (current) {
      incomeByCategory.set(tx.categoryName, {
        amount: current.amount + tx.amount,
        color: current.color,
      });
      continue;
    }

    incomeByCategory.set(tx.categoryName, {
      amount: tx.amount,
      color: category.color,
    });
  }

  return Array.from(incomeByCategory.entries())
    .map(([name, values]) => ({
      x: name,
      y: values.amount,
      color: values.color,
    }))
    .sort((a, b) => b.y - a.y);
};

export const buildReportStatistics = (
  transactions: Transaction[],
  period: ReportPeriod,
  nowInput?: dayjs.Dayjs
): ReportStatistics => {
  const now = nowInput ?? dayjs();

  const currentRange = getPeriodRange(period, now);
  const previousRange = getPreviousPeriodRange(period, now);

  const currentTransactions = filterByRange(
    transactions,
    currentRange.start,
    currentRange.end
  );
  const previousTransactions = filterByRange(
    transactions,
    previousRange.start,
    previousRange.end
  );

  const current = toSummary(currentTransactions);
  const previous = toSummary(previousTransactions);

  return {
    comparison: {
      period,
      current,
      previous,
      incomeDelta: current.income - previous.income,
      expenseDelta: current.expense - previous.expense,
      balanceDelta: current.balance - previous.balance,
    },
    trend: buildTrend(transactions, period, now),
    expensePie: buildExpensePie(currentTransactions),
    incomePie: buildIncomePie(currentTransactions),
  };
};

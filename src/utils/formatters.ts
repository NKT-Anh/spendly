// ============================================================
// SPENDLY - Formatters Utility
// ============================================================
import dayjs from 'dayjs';
import 'dayjs/locale/vi';

dayjs.locale('vi');

// Format currency VND
export const formatCurrency = (amount: number): string => {
  if (amount >= 1_000_000) {
    const millions = amount / 1_000_000;
    return millions % 1 === 0
      ? `${millions.toFixed(0)}tr ₫`
      : `${millions.toFixed(1)}tr ₫`;
  }
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount);
};

// Format full currency always
export const formatCurrencyFull = (amount: number): string =>
  new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount);

// Format date display
export const formatDate = (date: string): string => {
  const d = dayjs(date);
  const today = dayjs();
  const yesterday = today.subtract(1, 'day');

  if (d.isSame(today, 'day')) return 'Hôm nay';
  if (d.isSame(yesterday, 'day')) return 'Hôm qua';
  return d.format('dddd, DD/MM/YYYY');
};

// Format short date
export const formatShortDate = (date: string): string =>
  dayjs(date).format('DD/MM');

// Format month
export const formatMonth = (date: string): string =>
  dayjs(date).format('MMMM YYYY');

// Today as YYYY-MM-DD string
export const todayString = (): string => dayjs().format('YYYY-MM-DD');

// Check if date is in the future
export const isFutureDate = (date: string): boolean =>
  dayjs(date).isAfter(dayjs(), 'day');

// Parse VND amount from any formatted input by keeping digits only.
export const parseAmount = (value: string): number => {
  const digits = value.replace(/\D/g, '');
  if (!digits) return 0;
  return Number.parseInt(digits, 10);
};

// Format number while typing
export const formatAmountInput = (value: string): string => {
  const digits = value.replace(/\D/g, '');
  if (!digits) return '';
  return parseInt(digits, 10).toLocaleString('vi-VN');
};

// Format date time friendly for logs
export const formatDateTimeFriendly = (timestamp: number): string => {
  const d = dayjs(timestamp);
  const now = dayjs();
  
  if (d.isSame(now, 'day')) return `Hôm nay, ${d.format('HH:mm')}`;
  if (d.isSame(now.subtract(1, 'day'), 'day')) return `Hôm qua, ${d.format('HH:mm')}`;
  return d.format('DD/MM/YYYY, HH:mm');
};

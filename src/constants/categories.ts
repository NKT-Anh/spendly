// categories.ts
import { Category } from '../types';

// Vector icons từ MaterialCommunityIcons
// npm i @expo/vector-icons
// import MaterialCommunityIcons từ nơi render

export const DEFAULT_WALLET_ID = 'cash_default';
export const DEFAULT_WALLET_NAME = 'Tiền mặt';

export const CATEGORIES: Category[] = [
  // Expense categories
  { id: 'food',          name: 'Ăn uống',     icon: 'food-fork-drink', color: '#F59E0B', type: 'expense' },
  { id: 'transport',     name: 'Di chuyển',   icon: 'car',              color: '#3B82F6', type: 'expense' },
  { id: 'shopping',      name: 'Mua sắm',     icon: 'shopping',         color: '#EC4899', type: 'expense' },
  { id: 'entertainment', name: 'Giải trí',    icon: 'movie',            color: '#8B5CF6', type: 'expense' },
  { id: 'health',        name: 'Sức khỏe',    icon: 'pill',             color: '#10B981', type: 'expense' },
  { id: 'education',     name: 'Học tập',     icon: 'book-open',        color: '#06B6D4', type: 'expense' },
  { id: 'bills',         name: 'Hóa đơn',     icon: 'flash',            color: '#F97316', type: 'expense' },
  { id: 'other',         name: 'Khác',        icon: 'dots-horizontal',  color: '#94A3B8', type: 'expense' },

  // Income categories
  { id: 'salary',        name: 'Lương',       icon: 'briefcase',        color: '#10B981', type: 'income' },
  { id: 'freelance',     name: 'Thu ngoài',   icon: 'laptop',           color: '#84CC16', type: 'income' },
  { id: 'investment',    name: 'Đầu tư',      icon: 'chart-line',       color: '#F59E0B', type: 'income' },
];

// Filter theo type
export const EXPENSE_CATEGORIES = CATEGORIES.filter((c) => c.type === 'expense');
export const INCOME_CATEGORIES = CATEGORIES.filter((c) => c.type === 'income');

// Lấy category theo id
export const getCategoryById = (id: string): Category =>
  CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];
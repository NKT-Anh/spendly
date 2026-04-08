// ============================================================
// SPENDLY - Settings Store (Zustand)
// Quản lý cài đặt: theme, currency, notifications, etc
// ============================================================
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type Theme = 'light' | 'dark' | 'auto';
export type Currency = 'VND' | 'USD' | 'EUR' | 'JPY';

export interface SettingsStore {
  theme: Theme;
  currency: Currency;
  notificationsEnabled: boolean;
  pushAlertsEnabled: boolean;
  budgetAlertThreshold: number; // 0.8 = 80%
  language: 'vi' | 'en';

  // Actions
  setTheme: (theme: Theme) => void;
  setCurrency: (currency: Currency) => void;
  setNotificationsEnabled: (enabled: boolean) => void;
  setPushAlertsEnabled: (enabled: boolean) => void;
  setBudgetAlertThreshold: (threshold: number) => void;
  setLanguage: (language: 'vi' | 'en') => void;
  resetSettings: () => void;
}

const DEFAULT_SETTINGS: Omit<
  SettingsStore,
  'setTheme' | 'setCurrency' | 'setNotificationsEnabled' | 'setPushAlertsEnabled' | 'setBudgetAlertThreshold' | 'setLanguage' | 'resetSettings'
> = {
  theme: 'light',
  currency: 'VND', // Cố định VND do mục tiêu thị trường VN
  notificationsEnabled: true,
  pushAlertsEnabled: true,
  budgetAlertThreshold: 0.8,
  language: 'vi',
};

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,

      setTheme: (theme) => set({ theme }),
      setCurrency: (currency) => set({ currency }),
      setNotificationsEnabled: (enabled) => set({ notificationsEnabled: enabled }),
      setPushAlertsEnabled: (enabled) => set({ pushAlertsEnabled: enabled }),
      setBudgetAlertThreshold: (threshold) => set({ budgetAlertThreshold: threshold }),
      setLanguage: (language) => set({ language }),

      resetSettings: () => set({ ...DEFAULT_SETTINGS }),
    }),
    {
      name: 'spendly-settings', // Tên key lưu trong AsyncStorage
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);

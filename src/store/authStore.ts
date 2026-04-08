// ============================================================
// SPENDLY - Auth Store (Zustand Premium)
// ============================================================
import { create } from 'zustand';
import { authService } from '../services/authService';
import { User } from '../types';

export interface AuthStore {
  user: User | null;
  isLoading: boolean;
  isBootstrapping: boolean;
  isAuthenticated: boolean;
  
  // Actions
  setUser: (user: User | null) => void;
  setLoading: (loading: boolean) => void;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updateProfile: (payload: { name: string; avatar?: string }) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  logout: () => Promise<void>;
  initAuth: () => () => void;
}

export const useAuthStore = create<AuthStore>((set) => ({
  user: null,
  isLoading: true, // Để true ban đầu để app kiểm tra trạng thái đăng nhập khi khởi động
  isBootstrapping: true,
  isAuthenticated: false,

  setUser: (user) => set({ 
    user, 
    isAuthenticated: !!user, 
    isLoading: false,
    isBootstrapping: false,
  }),

  setLoading: (isLoading) => set({ isLoading }),

  login: async (email, password) => {
    set({ isLoading: true });
    try {
      const user = await authService.login(email, password);
      set({ user, isAuthenticated: true });
    } finally {
      // Dùng finally để đảm bảo isLoading luôn về false
      set({ isLoading: false });
    }
  },

  register: async (name, email, password) => {
    set({ isLoading: true });
    try {
      const user = await authService.register(name, email, password);
      set({ user, isAuthenticated: true });
    } finally {
      set({ isLoading: false });
    }
  },

  resetPassword: async (email) => {
    // Khong dung isLoading toan cuc de tranh hien splash loading o RootNavigator.
    await authService.resetPassword(email);
  },

  updateProfile: async (payload) => {
    const currentUser = useAuthStore.getState().user;
    if (!currentUser) {
      throw new Error('Bạn chưa đăng nhập');
    }

    set({ isLoading: true });
    try {
      const updatedUser = await authService.updateAccountProfile(currentUser.id, payload);
      set({ user: updatedUser, isAuthenticated: true });
    } finally {
      set({ isLoading: false });
    }
  },

  changePassword: async (currentPassword, newPassword) => {
    set({ isLoading: true });
    try {
      await authService.changePassword(currentPassword, newPassword);
    } finally {
      set({ isLoading: false });
    }
  },

  logout: async () => {
    set({ isLoading: true });
    try {
      await authService.logout();
      set({ user: null, isAuthenticated: false });
    } finally {
      set({ isLoading: false });
    }
  },

  initAuth: () => {
    // Lắng nghe sự thay đổi trạng thái từ Firebase (onAuthStateChanged)
    const unsubscribe = authService.onAuthStateChange((user) => {
      set({ user, isAuthenticated: !!user, isLoading: false, isBootstrapping: false });
    });
    return unsubscribe;
  },
}));
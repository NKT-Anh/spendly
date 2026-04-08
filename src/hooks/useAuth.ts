// ============================================================
// SPENDLY - useAuth Hook
// ============================================================
import { useEffect } from 'react';
import { useAuthStore } from '../store/authStore';

export const useAuth = () => {
  const { user, isLoading, isAuthenticated, login, register, logout, initAuth } =
    useAuthStore();

  useEffect(() => {
    const unsubscribe = initAuth();
    return unsubscribe;
  }, [initAuth]);

  return { user, isLoading, isAuthenticated, login, register, logout };
};

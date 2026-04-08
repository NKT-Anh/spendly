import { useEffect } from 'react';
import { AuthStore, useAuthStore } from '../store/authStore';
import { useWalletStore } from '../store/walletStore';

export const useWallets = () => {
  const user = useAuthStore((s: AuthStore) => s.user);
  const {
    wallets,
    selectedWalletId,
    isLoading,
    error,
    fetchWallets,
    createWallet,
    editWallet,
    removeWallet,
    selectWallet,
    getTotalBalance,
  } = useWalletStore();

  useEffect(() => {
    if (user?.id) {
      fetchWallets(user.id);
    }
  }, [user?.id, fetchWallets]);

  return {
    wallets,
    selectedWalletId,
    isLoading,
    error,
    selectWallet,
    getTotalBalance,
    createWallet: (payload: Parameters<typeof createWallet>[1]) => {
      if (!user?.id) return Promise.resolve();
      return createWallet(user.id, payload);
    },
    editWallet,
    removeWallet,
    refresh: () => user?.id && fetchWallets(user.id),
  };
};

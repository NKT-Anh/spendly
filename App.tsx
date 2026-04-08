import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RootNavigator } from './src/navigation/RootNavigator';
import { useAuthStore } from './src/store/authStore';
import { useSpendingGroupStore } from './src/store/spendingGroupStore';

export default function App() {
  const initAuth = useAuthStore((s) => s.initAuth);
  const initSync = useSpendingGroupStore((s) => s.initSync);
  const cleanup = useSpendingGroupStore((s) => s.cleanup);
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    // Khởi tạo listener kiểm tra đăng nhập
    const unsubscribe = initAuth();
    return unsubscribe; // Cleanup khi unmount
  }, [initAuth]);

  // Khi user đăng nhập/đăng xuất -> bật/tắt sync SpendingGroup
  useEffect(() => {
    if (user?.id) {
      initSync(user.id);
    } else {
      cleanup();
    }
  }, [user?.id]);

  return (
    <SafeAreaProvider>
      <StatusBar style="light" translucent />
      <RootNavigator />
    </SafeAreaProvider>
  );
}
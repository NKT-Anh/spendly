// ============================================================
// SPENDLY - RootNavigator
// Auth-aware root navigator - switches between Auth and App stacks
// ============================================================
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React, { useEffect, useState } from 'react';
import { AddTransactionScreen } from '../screens/AddTransactionScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { AccountScreen } from '../screens/AccountScreen';
import { WalletManagementScreen } from '../screens/WalletManagementScreen';
import { SpendingGroupScreen } from '../screens/SpendingGroupScreen';
import { SpendingGroupDetailScreen } from '../screens/spending-group/SpendingGroupDetailScreen';
import { FamilyListScreen } from '../screens/family/FamilyListScreen';
import { FamilyDetailScreen } from '../screens/family/FamilyDetailScreen';
import SplashScreen from '../screens/SplashScreen';
import { TermsScreen } from '../screens/TermsScreen';
import { TransactionDetailScreen } from '../screens/TransactionDetailScreen';
import { useAuthStore } from '../store/authStore';
import { CustomNavbar } from '../components/CustomNavbar';
import { Transaction } from '../types';
import { TabNavigator } from './TabNavigator';

// Param list for typed navigation
export type RootStackParamList = {
  Terms: { isSettings?: boolean } | undefined;
  Login: undefined;
  MainTabs: undefined;
  AddTransaction: undefined;
  TransactionDetail: { transaction: Transaction };
  Account: undefined;
  Settings: undefined;
  WalletManagement: undefined;
  SpendingGroup: undefined;
  SpendingGroupDetail: { groupId: string; groupName: string };
  FamilyList: undefined;
  FamilyDetail: { familyId: string; familyName: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export const RootNavigator: React.FC = () => {
  const { isAuthenticated, isBootstrapping } = useAuthStore();
  const [showSplash, setShowSplash] = useState(true);
  const [hasAgreedTerms, setHasAgreedTerms] = useState<boolean | null>(null);

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const agreed = await AsyncStorage.getItem('hasAgreedToTerms');
        setHasAgreedTerms(agreed === 'true');
      } catch {
        setHasAgreedTerms(false);
      }
      
      // Thời gian hiển thị Splash Screen giả lập 2.5 giây
      setTimeout(() => {
        setShowSplash(false);
      }, 2500);
    };
    
    bootstrap();
  }, []);

  if (isBootstrapping || showSplash || hasAgreedTerms === null) {
    return <SplashScreen onFinish={() => setShowSplash(false)} />;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'fade' }}>
        {!isAuthenticated ? (
          <>
            {!hasAgreedTerms && <Stack.Screen name="Terms" component={TermsScreen} />}
            <Stack.Screen name="Login" component={LoginScreen} />
          </>
        ) : (
          <>
            <Stack.Screen name="MainTabs" component={TabNavigator} />
            <Stack.Screen
              name="AddTransaction"
              component={AddTransactionScreen}
              options={{ animation: 'fade_from_bottom', presentation: 'modal' }}
            />
            <Stack.Screen
              name="TransactionDetail"
              component={TransactionDetailScreen}
              options={{ animation: 'slide_from_right' }}
            />
            <Stack.Screen 
              name="Account" 
              component={AccountScreen} 
              options={({navigation}) => ({ header: () => <CustomNavbar title="Tài khoản" subtitle="Thông tin cá nhân & bảo mật" canGoBack onBack={navigation.goBack} />, headerShown: true })}
            />
            <Stack.Screen 
              name="Settings" 
              component={SettingsScreen} 
              options={({navigation}) => ({ header: () => <CustomNavbar title="Cài đặt" subtitle="Tuỳ chỉnh ứng dụng" canGoBack onBack={navigation.goBack} />, headerShown: true })}
            />
            <Stack.Screen 
              name="WalletManagement" 
              component={WalletManagementScreen} 
              options={({navigation}) => ({ header: () => <CustomNavbar title="Ví cá nhân" subtitle="Quản lý số dư và tài khoản" canGoBack onBack={navigation.goBack} />, headerShown: true })}
            />
            <Stack.Screen 
              name="SpendingGroup" 
              component={SpendingGroupScreen} 
              options={({navigation}) => ({ header: () => <CustomNavbar title="Nhóm chi tiêu" subtitle="Chia sẻ & quản lý chung" canGoBack onBack={navigation.goBack} />, headerShown: true })}
            />
            <Stack.Screen 
              name="SpendingGroupDetail" 
              component={SpendingGroupDetailScreen} 
              options={({navigation, route}) => ({ 
                header: () => <CustomNavbar title={route.params?.groupName ?? 'Chi tiết nhóm'} subtitle="Ví & báo cáo nhóm" canGoBack onBack={navigation.goBack} />, 
                headerShown: true 
              })}
            />
            <Stack.Screen 
              name="FamilyList" 
              component={FamilyListScreen} 
              options={({ navigation }) => ({ header: () => <CustomNavbar title="Nhóm Gia Đình" subtitle="Chi tiêu & đóng góp chung" canGoBack onBack={navigation.goBack} />, headerShown: true })}
            />
            <Stack.Screen 
              name="FamilyDetail" 
              component={FamilyDetailScreen} 
              options={({ navigation, route }) => ({ header: () => <CustomNavbar title={route.params?.familyName ?? 'Chi tiết nhóm'} subtitle="Quản lý chi tiêu gia đình" canGoBack onBack={navigation.goBack} />, headerShown: true })}
            />
            <Stack.Screen 
              name="Terms" 
              component={TermsScreen} 
              options={{ animation: 'slide_from_bottom' }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

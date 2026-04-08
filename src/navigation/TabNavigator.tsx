// ============================================================
// SPENDLY - Floating TabNavigator (No-SVG Edition)
// ============================================================
import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import {
  Dimensions,
  Platform,
  StyleSheet,
  TouchableOpacity,
  View
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CustomNavbar } from '../components/CustomNavbar';
import { useAuthStore } from '../store/authStore';

// Mock Screens
import { AccountScreen } from '../screens/AccountScreen';
import { CalendarScreen } from '../screens/CalendarScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { ReportsScreen } from '../screens/ReportsScreen';
import { UtilityHubScreen } from '../screens/UtilityHubScreen';

const { width } = Dimensions.get('window');

// --- Types ---
type TabParamList = {
  Home: undefined;
  Calendar: undefined;
  AddAction: undefined;
  Reports: undefined;
  UtilityHub: undefined;
};

const Tab = createBottomTabNavigator<TabParamList>();

const getHeaderTitle = (routeName: string) => {
  switch (routeName) {
    case 'Home': return { title: 'Spendly', subtitle: 'Quản lý tài chính thật vui' };
    case 'Calendar': return { title: 'Lịch trình', subtitle: 'Chi tiết theo ngày' };
    case 'Reports': return { title: 'Thống kê', subtitle: 'Phân tích thu chi' };
    case 'UtilityHub': return { title: 'Tiện ích', subtitle: 'Tính năng mở rộng' };
    default: return { title: 'Spendly', subtitle: '' };
  }
};

export const TabNavigator = () => {
  const insets = useSafeAreaInsets();
  const logout = useAuthStore((state) => state.logout);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: true,
        tabBarShowLabel: false,
        header: () => {
          const { title, subtitle } = getHeaderTitle(route.name);
          return <CustomNavbar title={title} subtitle={subtitle} showLogout onLogout={logout} />;
        },
        tabBarStyle: {
          position: 'absolute',
          backgroundColor: '#FFFFFF',
          borderTopWidth: 0,
          marginHorizontal: 20,
          bottom: insets.bottom > 0 ? insets.bottom : 20,
          height: 52,
          borderRadius: 32, // Tạo hình viên thuốc (Capsule)
          // Đổ bóng cho toàn bộ thanh menu
          ...Platform.select({
            ios: {
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 10 },
              shadowOpacity: 0.1,
              shadowRadius: 15,
            },
            android: { elevation: 10 },
          }),
        },
      })}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabItem icon="home" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="Calendar"
        component={CalendarScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabItem icon="calendar" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="AddAction"
        component={View}
        options={({ navigation }) => ({
          tabBarButton: () => (
            <View style={styles.fabWrapper}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  (navigation as any).navigate('AddTransaction');
                }}
                style={styles.fabContainer}
              >
                <LinearGradient colors={['#8E2DE2', '#4A00E0']} style={styles.fabGradient}>
                  <Ionicons name="add" size={32} color="#FFF" />
                </LinearGradient>
              </TouchableOpacity>
            </View>
          ),
        })}
      />
      <Tab.Screen
        name="Reports"
        component={ReportsScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabItem icon="pie-chart" focused={focused} />,
        }}
      />
      <Tab.Screen
        name="UtilityHub"
        component={UtilityHubScreen}
        options={{
          tabBarIcon: ({ focused }) => <TabItem icon="grid" focused={focused} />,
        }}
      />
    </Tab.Navigator>
  );
};

// --- Sub-Components ---
const TabItem = ({ icon, focused }: { icon: any; focused: boolean }) => (
  <View style={styles.tabIconWrap}>
    <Ionicons
      name={focused ? icon : `${icon}-outline`}
      size={26}
      color={focused ? '#6A1B9A' : '#BDBDBD'}
    />
  </View>
);

const styles = StyleSheet.create({
  tabIconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
  },
  fabWrapper: {
    width: 70,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabContainer: {
    top: -10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fabGradient: {
    width: 58,
    height: 58,
    borderRadius: 29,
    justifyContent: 'center',
    alignItems: 'center',
    // Viền trắng tạo chiều sâu
    borderWidth: 4,
    borderColor: '#FFFFFF',
    // Đổ bóng cho riêng nút FAB
    shadowColor: '#4A00E0',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
  },
});
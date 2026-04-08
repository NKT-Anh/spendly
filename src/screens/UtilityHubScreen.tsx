// ============================================================
// SPENDLY - UtilityHubScreen
// Dashboard tiện ích: Profile, Settings, Wallets, Goals, etc
// ============================================================
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CustomAlertModal } from '../components/CustomAlertModal';
import { BorderRadius, Colors, Spacing, Typography } from '../constants/colors';
import { useWallets } from '../hooks/useWallets';
import { RootStackParamList } from '../navigation/RootNavigator';
import { useAuthStore } from '../store/authStore';
import { formatCurrencyFull } from '../utils/formatters';

type MaterialIconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

interface UtilityTile {
  id: string;
  title: string;
  icon: MaterialIconName;
  color: string;
  badge?: string | number;
  description?: string;
  onPress: () => void;
}

export const UtilityHubScreen: React.FC = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { user } = useAuthStore();
  const { wallets, getTotalBalance } = useWallets();

  const getVietnamGreeting = () => {
    const date = new Date();
    const utcHours = date.getUTCHours();
    const vnHours = (utcHours + 7) % 24;

    if (vnHours >= 5 && vnHours < 11) return 'Chào buổi sáng';
    if (vnHours >= 11 && vnHours < 14) return 'Chào buổi trưa';
    if (vnHours >= 14 && vnHours < 18) return 'Chào buổi chiều';
    return 'Chào buổi tối';
  };
  const [hiddenBadges, setHiddenBadges] = useState<Record<string, boolean>>({});
  const [comingSoonAlert, setComingSoonAlert] = useState({
    visible: false,
    title: '',
    message: '',
  });

  const handleComingSoon = (feature: string) => {
    setComingSoonAlert({
      visible: true,
      title: 'Sắp ra mắt',
      message: `Tính năng "${feature}" sẽ được phát hành trong thời gian tới`,
    });
  };

  const hasVisibleBadgeValue = (badge?: string | number) => {
    if (badge === undefined || badge === null) return false;
    if (typeof badge === 'number') return badge > 0;
    return badge.trim() !== '' && badge !== '0';
  };

  const handleUtilityPress = (tile: UtilityTile) => {
    if (hasVisibleBadgeValue(tile.badge)) {
      setHiddenBadges((prev) => ({ ...prev, [tile.id]: true }));
    }
    tile.onPress();
  };

  const utilities: UtilityTile[] = [
    {
      id: 'settings',
      title: 'Cài đặt',
      icon: 'cog',
      color: Colors.brand.blue,
      description: 'Tùy chỉnh ứng dụng',
      onPress: () => navigation.navigate('Settings'),
    },
    {
      id: 'wallets',
      title: 'Ví tiền',
      icon: 'wallet',
      color: Colors.income,
      badge: wallets.length,
      description: `${formatCurrencyFull(getTotalBalance())}`,
      onPress: () => navigation.navigate('WalletManagement'),
    },
    {
      id: 'goals',
      title: 'Mục tiêu',
      icon: 'bullseye',
      color: Colors.brand.cyan,
      badge: '0',
      description: 'Tiết kiệm & mục tiêu',
      onPress: () => handleComingSoon('Mục tiêu tiết kiệm'),
    },
    {
      id: 'family',
      title: 'Nhóm Gia Đình',
      icon: 'home-heart',
      color: '#10B981',
      description: 'Chi tiêu & đóng góp chung',
      onPress: () => navigation.navigate('FamilyList'),
    },
    // {
    //   id: 'spendingGroup',
    //   title: 'Nhóm chi tiêu',
    //   icon: 'home-group',
    //   color: '#FF6B6B',
    //   description: 'Chia sẻ & quản lý chung',
    //   onPress: () => navigation.navigate('SpendingGroup'),
    // },
    {
      id: 'friends',
      title: 'Bạn bè',
      icon: 'account-multiple',
      color: '#FFD93D',
      description: 'Kết nối & chia sẻ',
      onPress: () => handleComingSoon('Bạn bè'),
    },
  ];

  const UtilityItem = ({ tile }: { tile: UtilityTile }) => (
    <TouchableOpacity
      style={[
        styles.utilityRow,
        {
          borderLeftColor: tile.color,
          backgroundColor: `${tile.color}10`,
        },
      ]}
      onPress={() => handleUtilityPress(tile)}
      activeOpacity={0.75}
      accessibilityRole="button"
      accessibilityLabel={tile.title}
    >
      <View
        style={[
          styles.utilityIconContainer,
          { backgroundColor: `${tile.color}24`, borderColor: `${tile.color}45` },
        ]}
      >
        <MaterialCommunityIcons name={tile.icon} size={20} color={tile.color} />
        {hasVisibleBadgeValue(tile.badge) && !hiddenBadges[tile.id] && (
          <View style={styles.tileBadge}>
            <Text style={styles.tileBadgeText}>{tile.badge}</Text>
          </View>
        )}
      </View>

      <View style={styles.utilityContent}>
        <Text style={styles.utilityTitle}>{tile.title}</Text>
        {!!tile.description && (
          <Text style={styles.utilityDescription} numberOfLines={1}>
            {tile.description}
          </Text>
        )}
      </View>

      <MaterialCommunityIcons name="chevron-right" size={20} color={tile.color} />
    </TouchableOpacity>
  );

  const UtilityList = () => (
    <View style={styles.utilitiesList}>
      {utilities.map((tile, index) => (
        <React.Fragment key={tile.id}>
          <UtilityItem tile={tile} />
          {index < utilities.length - 1 && <View style={styles.utilitiesSpacer} />}
        </React.Fragment>
      ))}
    </View>
  );

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <LinearGradient colors={Colors.brand.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.header}>
          <Text style={styles.title}>{getVietnamGreeting()}, {user?.name || 'bạn'}! 👋</Text>
          <Text style={styles.subtitle}>Quản lý tài khoản, ví và cài đặt cá nhân</Text>
        </LinearGradient>

        {/* User Card */}
        {user && (
          <TouchableOpacity
            style={styles.userCard}
            onPress={() => navigation.navigate('Account')}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Mở thông tin tài khoản"
          >
            <View style={styles.userAvatar}>
              <Text style={styles.userAvatarText}>{user.name?.charAt(0).toUpperCase() || 'U'}</Text>
            </View>
            <View style={styles.userInfo}>
              <Text style={styles.userName}>{user.name || 'User'}</Text>
              <Text style={styles.userEmail}>{user.email}</Text>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={24} color={Colors.text.secondary} />
          </TouchableOpacity>
        )}

        {/* Utilities List */}
        <UtilityList />

        {/* Quick Links */}
        <View style={styles.quickLinks}>
          <Text style={styles.quickLinksTitle}>Liên kết nhanh</Text>
          <View style={styles.quickLinksCard}>
            <TouchableOpacity
              style={styles.quickLink}
              onPress={() => handleComingSoon('Hỗ trợ')}
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons name="help-circle" size={20} color={Colors.income} />
              <View style={styles.quickLinkContent}>
                <Text style={styles.quickLinkTitle}>Trung tâm hỗ trợ</Text>
                <Text style={styles.quickLinkDesc}>Câu hỏi thường gặp & hỗ trợ</Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={20} color={Colors.text.secondary} />
            </TouchableOpacity>

            <View style={styles.quickLinkDivider} />

            <TouchableOpacity
              style={styles.quickLink}
              onPress={() => handleComingSoon('Feedback')}
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons name="message-plus" size={20} color={Colors.brand.blue} />
              <View style={styles.quickLinkContent}>
                <Text style={styles.quickLinkTitle}>Góp ý & báo cáo lỗi</Text>
                <Text style={styles.quickLinkDesc}>Giúp chúng tôi cải thiện</Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={20} color={Colors.text.secondary} />
            </TouchableOpacity>

            <View style={styles.quickLinkDivider} />

            <TouchableOpacity
              style={styles.quickLink}
              onPress={() => handleComingSoon('Rate')}
              activeOpacity={0.7}
            >
              <MaterialCommunityIcons name="star" size={20} color={Colors.brand.cyan} />
              <View style={styles.quickLinkContent}>
                <Text style={styles.quickLinkTitle}>Đánh giá ứng dụng</Text>
                <Text style={styles.quickLinkDesc}>Cho chúng tôi biết bạn nghĩ gì</Text>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={20} color={Colors.text.secondary} />
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      <CustomAlertModal
        visible={comingSoonAlert.visible}
        mode="notify"
        tone="info"
        title={comingSoonAlert.title}
        message={comingSoonAlert.message}
        confirmText="Đã hiểu"
        onConfirm={() => setComingSoonAlert((prev) => ({ ...prev, visible: false }))}
        onCancel={() => setComingSoonAlert((prev) => ({ ...prev, visible: false }))}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.bg.primary,
  },
  content: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: 120,
    gap: Spacing.sm,
  },
  header: {
    marginBottom: Spacing.sm,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
  },
  title: {
    ...Typography.h3,
    color: '#fff',
  },
  subtitle: {
    ...Typography.xs,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 2,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F7FCF9',
    borderRadius: BorderRadius.md,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#DCF2E3',
    marginBottom: Spacing.sm,
    gap: 10,
  },
  userAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.income,
    justifyContent: 'center',
    alignItems: 'center',
  },
  userAvatarText: {
    ...Typography.h3,
    color: '#fff',
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    ...Typography.bodyBold,
    color: Colors.text.primary,
  },
  userEmail: {
    ...Typography.xs,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  utilitiesList: {
    marginTop: Spacing.xs,
  },
  utilityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border.default,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  utilityIconContainer: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    marginRight: 10,
    borderWidth: 1,
  },
  utilityContent: {
    flex: 1,
    marginRight: 8,
  },
  utilityTitle: {
    ...Typography.smallBold,
    color: Colors.text.primary,
  },
  utilityDescription: {
    ...Typography.xs,
    color: Colors.text.secondary,
    marginTop: 1,
  },
  tileBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: '#FF3B30',
    borderRadius: 12,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: Colors.bg.primary,
  },
  tileBadgeText: {
    fontSize: 10,
    color: '#fff',
    fontWeight: '800',
  },
  utilitiesSpacer: {
    height: Spacing.sm,
  },
  quickLinks: {
    gap: 6,
    marginTop: Spacing.sm,
  },
  quickLinksTitle: {
    ...Typography.xs,
    color: Colors.text.secondary,
    marginBottom: 2,
  },
  quickLinksCard: {
    gap: Spacing.sm,
  },
  quickLink: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    gap: 10,
    backgroundColor: Colors.bg.secondary,
    borderWidth: 1,
    borderColor: Colors.border.default,
    borderRadius: BorderRadius.md,
  },
  quickLinkDivider: { height: 0 },
  quickLinkContent: {
    flex: 1,
  },
  quickLinkTitle: {
    ...Typography.smallBold,
    color: Colors.text.primary,
  },
  quickLinkDesc: {
    ...Typography.xs,
    color: Colors.text.secondary,
    marginTop: 2,
  },
});

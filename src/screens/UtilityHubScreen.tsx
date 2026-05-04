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
  Share,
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
  const [showShareWalletOptions, setShowShareWalletOptions] = useState(false);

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

  const buildWalletShareMessage = (walletId: string) => {
    const wallet = wallets.find((item) => item.id === walletId);
    if (!wallet) return '';
    return [
      'SPENDLY - CHIA SE VI',
      `Ten vi: ${wallet.name}`,
      `So du hien tai: ${formatCurrencyFull(wallet.balance)}`,
      '',
      'Duoc chia se tu ung dung Spendly.',
    ].join('\n');
  };

  const handleShareWallet = async (walletId: string) => {
    const wallet = wallets.find((item) => item.id === walletId);
    if (!wallet) return;

    try {
      await Share.share({
        title: `Chia se vi ${wallet.name}`,
        message: buildWalletShareMessage(walletId),
      });
    } catch {
      setComingSoonAlert({
        visible: true,
        title: 'Khong the chia se',
        message: 'Co loi xay ra khi mo chia se vi.',
      });
    }
  };

  const handleConnectShare = () => {
    if (wallets.length === 0) {
      setComingSoonAlert({
        visible: true,
        title: 'Chua co vi de chia se',
        message: 'Ban can tao it nhat 1 vi truoc khi chia se.',
      });
      return;
    }

    if (wallets.length === 1) {
      handleShareWallet(wallets[0].id);
      return;
    }

    setShowShareWalletOptions(true);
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

  const UtilityList = () => (
    <View style={styles.listContainer}>
      {utilities.map((tile, index) => (
        <React.Fragment key={tile.id}>
          <TouchableOpacity
            style={styles.listItem}
            onPress={() => handleUtilityPress(tile)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={tile.title}
          >
            <View style={[styles.iconBox, { backgroundColor: `${tile.color}15` }]}>
              <MaterialCommunityIcons name={tile.icon} size={22} color={tile.color} />
            </View>

            <View style={styles.itemContent}>
              <Text style={styles.itemTitle}>{tile.title}</Text>
              {tile.description && <Text style={styles.itemDesc}>{tile.description}</Text>}
            </View>

            {hasVisibleBadgeValue(tile.badge) && !hiddenBadges[tile.id] && (
              <View style={styles.itemBadge}>
                <Text style={styles.itemBadgeText}>{tile.badge}</Text>
              </View>
            )}

            <MaterialCommunityIcons name="chevron-right" size={20} color="#C7C7CC" />
          </TouchableOpacity>

          {index < utilities.length - 1 && <View style={styles.divider} />}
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

        <View style={styles.socialSection}>
          <Text style={styles.socialTitle}>Kết nối & chia sẻ</Text>
          <View style={styles.socialActionsRow}>
            <TouchableOpacity style={styles.socialActionBtn} onPress={handleConnectShare} activeOpacity={0.85}>
              <MaterialCommunityIcons name="share-variant-outline" size={18} color={Colors.income} />
              <Text style={styles.socialActionText}>Chia sẻ vào ví</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.socialActionBtn}
              onPress={() => navigation.navigate('WalletManagement')}
              activeOpacity={0.85}
            >
              <MaterialCommunityIcons name="wallet-outline" size={18} color={Colors.brand.blue} />
              <Text style={styles.socialActionText}>Quản lý ví</Text>
            </TouchableOpacity>
          </View>
        </View>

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

      <CustomAlertModal
        visible={showShareWalletOptions}
        mode="options"
        title="Chọn ví để chia sẻ"
        message="Bạn muốn chia sẻ thông tin ví nào?"
        options={[
          ...wallets.slice(0, 6).map((wallet) => ({
            text: `${wallet.name} • ${formatCurrencyFull(wallet.balance)}`,
            onPress: () => {
              setShowShareWalletOptions(false);
              handleShareWallet(wallet.id);
            },
          })),
          { text: 'Hủy', style: 'cancel' as const, onPress: () => setShowShareWalletOptions(false) },
        ]}
        onCancel={() => setShowShareWalletOptions(false)}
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
  listContainer: {
    backgroundColor: '#fff',
    borderRadius: 20,
    paddingHorizontal: Spacing.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
    marginVertical: Spacing.md,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  itemContent: {
    flex: 1,
    justifyContent: 'center',
  },
  itemTitle: {
    ...Typography.smallBold,
    fontSize: 15,
    color: Colors.text.primary,
  },
  itemDesc: {
    ...Typography.xs,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F3F5',
  },
  itemBadge: {
    backgroundColor: '#FF3B30',
    borderRadius: 10,
    paddingHorizontal: 8,
    height: 20,
    justifyContent: 'center',
    marginRight: 8,
  },
  itemBadgeText: {
    fontSize: 11,
    color: '#fff',
    fontWeight: 'bold',
  },
  socialSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: '#E8EDF5',
    padding: 12,
    marginTop: Spacing.xs,
  },
  socialTitle: {
    ...Typography.smallBold,
    color: Colors.text.primary,
    marginBottom: 10,
  },
  socialActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  socialActionBtn: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#F6F9FF',
    borderWidth: 1,
    borderColor: '#E6ECF8',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  socialActionText: {
    ...Typography.smallBold,
    color: Colors.text.primary,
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

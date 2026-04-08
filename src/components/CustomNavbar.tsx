// ============================================================
// SPENDLY - CustomNavbar (Premium Glass & Soft Style)
// ============================================================
import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
    Platform,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
// Giả định bạn có LinearGradient, nếu không có hãy bỏ qua phần này
import { Colors, Spacing, Typography } from '../constants/colors';
import { CustomAlertModal } from './CustomAlertModal';

interface CustomNavbarProps {
  title: string;
  subtitle?: string;
  canGoBack?: boolean;
  onBack?: () => void;
  showLogout?: boolean;
  onLogout?: () => void;
}

export const CustomNavbar: React.FC<CustomNavbarProps> = ({
  title,
  subtitle,
  canGoBack = false,
  onBack,
  showLogout = false,
  onLogout,
}) => {
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const handleLogoutPress = () => {
    setShowLogoutConfirm(true);
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safeTop}>
      <View style={styles.container}>
        {/* LEFT SLOT */}
        <View style={styles.sideSlot}>
          {canGoBack && (
            <TouchableOpacity
              style={styles.iconBtn}
              onPress={onBack}
              activeOpacity={0.6}
            >
              <Ionicons name="chevron-back" size={22} color={Colors.text.primary} />
            </TouchableOpacity>
          )}
        </View>

        {/* CENTER SLOT: Tiêu đề căn lề trái sẽ tạo cảm giác hiện đại hơn (tùy chọn) */}
        {/* Ở đây mình giữ căn giữa nhưng làm font chữ mềm mại hơn */}
        <View style={styles.titleWrap}>
          <Text numberOfLines={1} style={styles.title}>
            {title}
          </Text>
          {subtitle && (
            <Text numberOfLines={1} style={styles.subtitle}>
              {subtitle}
            </Text>
          )}
          {/* Thanh chỉ báo nhỏ phía dưới tiêu đề (giống dấu chấm ở menu) */}
          <View style={styles.activeDot} />
        </View>

        {/* RIGHT SLOT */}
        <View style={[styles.sideSlot, { alignItems: 'flex-end' }]}>
          {showLogout && (
            <TouchableOpacity
              style={[styles.iconBtn, styles.logoutBtn]}
              onPress={handleLogoutPress}
              activeOpacity={0.7}
            >
              <Ionicons name="log-out-outline" size={20} color={Colors.error} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <CustomAlertModal
        visible={showLogoutConfirm}
        mode="confirm"
        title="Đăng xuất"
        message="Bạn có chắc chắn muốn đăng xuất không?"
        tone="warning"
        confirmText="Đăng xuất"
        cancelText="Hủy"
        onConfirm={() => {
          setShowLogoutConfirm(false);
          onLogout?.();
        }}
        onCancel={() => setShowLogoutConfirm(false)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeTop: {
    backgroundColor: Colors.bg.primary,
    // Thay border bằng Shadow mờ để trông "xịn" hơn
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.03,
        shadowRadius: 8,
      },
      android: {
        elevation: 3,
      },
    }),
    zIndex: 10,
  },
  container: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg, // Tăng padding để thoáng hơn
  },
  sideSlot: {
    width: 44,
    justifyContent: 'center',
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 14, // Bo góc lớn hơn cho giống menu dưới
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.bg.secondary,
    borderWidth: 1,
    borderColor: Colors.border.default, // Một lớp viền cực mảnh
  },
  logoutBtn: {
    backgroundColor: '#FFF5F5', // Đỏ cực nhạt (Pastel)
    borderColor: '#FFE3E3',
  },
  titleWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...Typography.h3,
    fontSize: 18,
    color: Colors.text.primary,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  subtitle: {
    ...Typography.xs,
    fontSize: 12,
    color: Colors.text.secondary,
    marginTop: 2,
    opacity: 0.7,
  },
  activeDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#8E24AA', // Màu tím chủ đạo giống Menu của bạn
    marginTop: 4,
  }
});
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CustomAlertModal } from '../components/CustomAlertModal';
import { Colors, Typography } from '../constants/colors';
import { useTransactions } from '../hooks/useTransactions';
import { useWallets } from '../hooks/useWallets';
import { useAuthStore } from '../store/authStore';
import { formatCurrencyFull } from '../utils/formatters';

const AVATAR_GRADIENTS: [string, string][] = [
  [Colors.brand.purple, Colors.brand.blue],
  [Colors.brand.blue, Colors.brand.cyan],
  ['#10B981', '#34D399'],
  ['#F59E0B', '#FB7185'],
];

const AVATAR_STYLE_PREFIX = 'gradient:';

const encodeAvatarStyle = (index: number) => `${AVATAR_STYLE_PREFIX}${index}`;

const decodeAvatarStyle = (avatar?: string) => {
  if (!avatar?.startsWith(AVATAR_STYLE_PREFIX)) return 0;
  const index = Number.parseInt(avatar.slice(AVATAR_STYLE_PREFIX.length), 10);
  return Number.isFinite(index) ? index : 0;
};

export const AccountScreen: React.FC = () => {
  const { user, isLoading, updateProfile, changePassword, logout } = useAuthStore();
  const { wallets, getTotalBalance } = useWallets();
  const { transactions } = useTransactions();
  const [name, setName] = useState(user?.name ?? '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showDeleteAccountConfirm, setShowDeleteAccountConfirm] = useState(false);
  const [avatarGradientIndex, setAvatarGradientIndex] = useState(() => decodeAvatarStyle(user?.avatar));
  const [isSavingAvatarStyle, setIsSavingAvatarStyle] = useState(false);
  const [systemNotice, setSystemNotice] = useState<{
    visible: boolean;
    title: string;
    message: string;
    tone: 'success' | 'error' | 'warning' | 'info';
  }>({
    visible: false,
    title: '',
    message: '',
    tone: 'info',
  });
  const [profileFeedback, setProfileFeedback] = useState<{
    visible: boolean;
    message: string;
    tone: 'success' | 'error' | 'warning' | 'info';
  }>({
    visible: false,
    message: '',
    tone: 'info',
  });
  const [passwordFeedback, setPasswordFeedback] = useState<{
    visible: boolean;
    message: string;
    tone: 'success' | 'error' | 'warning';
  }>({
    visible: false,
    message: '',
    tone: 'warning',
  });
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const initials = useMemo(() => {
    if (!name.trim()) return 'U';
    const parts = name.trim().split(' ');
    const first = parts[0]?.charAt(0) ?? '';
    const last = parts.length > 1 ? parts[parts.length - 1]?.charAt(0) ?? '' : '';
    return `${first}${last}`.toUpperCase();
  }, [name]);

  const memberSince = useMemo(() => {
    if (!user?.createdAt) return 'Không rõ';
    const date = new Date(user.createdAt);
    return `${date.getDate().toString().padStart(2, '0')}/${(date.getMonth() + 1)
      .toString()
      .padStart(2, '0')}/${date.getFullYear()}`;
  }, [user?.createdAt]);

  React.useEffect(() => {
    setAvatarGradientIndex(decodeAvatarStyle(user?.avatar));
  }, [user?.avatar]);

  const currentAvatarStyle = encodeAvatarStyle(avatarGradientIndex);

  const handleSave = async () => {
    if (!user) return;

    const trimmed = name.trim();
    if (!trimmed) {
      setProfileFeedback({
        visible: true,
        message: 'Vui lòng nhập tên hiển thị',
        tone: 'warning',
      });
      return;
    }

    if (trimmed === user.name) {
      setProfileFeedback({
        visible: true,
        message: 'Tên hiển thị hiện tại đã giống với dữ liệu lưu.',
        tone: 'info',
      });
      return;
    }

    setIsSavingProfile(true);
    try {
      await updateProfile({ name: trimmed, avatar: currentAvatarStyle });
      setProfileFeedback({
        visible: true,
        message: 'Thông tin tài khoản đã được lưu thành công.',
        tone: 'success',
      });
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Không thể cập nhật tài khoản';
      setProfileFeedback({
        visible: true,
        message,
        tone: 'error',
      });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword.trim()) {
      setPasswordFeedback({
        visible: true,
        message: 'Vui lòng nhập mật khẩu hiện tại',
        tone: 'warning',
      });
      return;
    }

    if (!newPassword.trim()) {
      setPasswordFeedback({
        visible: true,
        message: 'Vui lòng nhập mật khẩu mới',
        tone: 'warning',
      });
      return;
    }

    if (newPassword.length < 6) {
      setPasswordFeedback({
        visible: true,
        message: 'Mật khẩu mới phải có ít nhất 6 ký tự',
        tone: 'warning',
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordFeedback({
        visible: true,
        message: 'Mật khẩu mới và xác nhận mật khẩu không khớp',
        tone: 'warning',
      });
      return;
    }

    if (newPassword === currentPassword) {
      setPasswordFeedback({
        visible: true,
        message: 'Mật khẩu mới phải khác với mật khẩu hiện tại',
        tone: 'warning',
      });
      return;
    }

    setIsChangingPassword(true);
    try {
      await changePassword(currentPassword, newPassword);
      setPasswordFeedback({
        visible: true,
        message: 'Mật khẩu đã được thay đổi thành công.',
        tone: 'success',
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Không thể thay đổi mật khẩu';
      setPasswordFeedback({
        visible: true,
        message,
        tone: 'error',
      });
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleLogout = () => {
    setShowLogoutConfirm(true);
  };

  const handleEditAvatarStyle = async () => {
    if (!user) return;

    const nextIndex = (avatarGradientIndex + 1) % AVATAR_GRADIENTS.length;
    const nextAvatarStyle = encodeAvatarStyle(nextIndex);

    setIsSavingAvatarStyle(true);
    try {
      await updateProfile({ name: name.trim() || user.name, avatar: nextAvatarStyle });
      setAvatarGradientIndex(nextIndex);
      setSystemNotice({
        visible: true,
        title: 'Đã cập nhật avatar',
        message: 'Đã đổi kiểu nền avatar cho hồ sơ của bạn và lưu lại thành công.',
        tone: 'success',
      });
    } catch (e) {
      setSystemNotice({
        visible: true,
        title: 'Không thể lưu avatar',
        message: e instanceof Error ? e.message : 'Đã xảy ra lỗi khi lưu kiểu avatar.',
        tone: 'error',
      });
    } finally {
      setIsSavingAvatarStyle(false);
    }
  };

  const toCsvValue = (value: unknown) => {
    const raw = String(value ?? '');
    return `"${raw.replace(/"/g, '""')}"`;
  };

  const handleExportData = async () => {
    try {
      if (transactions.length === 0) {
        setSystemNotice({
          visible: true,
          title: 'Chưa có dữ liệu',
          message: 'Không có giao dịch để xuất báo cáo CSV.',
          tone: 'warning',
        });
        return;
      }

      const header = ['id', 'date', 'type', 'amount', 'category', 'wallet', 'note'];
      const rows = transactions.map((tx) => [
        tx.id,
        tx.date,
        tx.type,
        tx.amount,
        tx.categoryName,
        tx.walletName,
        tx.note,
      ]);

      const csv = [header, ...rows]
        .map((row) => row.map((cell) => toCsvValue(cell)).join(','))
        .join('\n');

      await Share.share({
        title: 'Spendly_Transactions.csv',
        message: csv,
      });
    } catch (e) {
      setSystemNotice({
        visible: true,
        title: 'Xuất dữ liệu thất bại',
        message: e instanceof Error ? e.message : 'Đã xảy ra lỗi khi xuất CSV.',
        tone: 'error',
      });
    }
  };

  const handleDownloadTemplate = async () => {
    try {
      const templateHeader = ['date', 'type', 'amount', 'category', 'wallet', 'note'];
      const templateSample = ['2026-01-15', 'expense', 120000, 'Ăn uống', 'Ví tiền mặt', 'Cà phê sáng'];
      const csvTemplate = [templateHeader, templateSample]
        .map((row) => row.map((cell) => toCsvValue(cell)).join(','))
        .join('\n');

      await Share.share({
        title: 'Spendly_CSV_Template.csv',
        message: csvTemplate,
      });
    } catch (e) {
      setSystemNotice({
        visible: true,
        title: 'Tải mẫu thất bại',
        message: e instanceof Error ? e.message : 'Không thể tạo mẫu CSV lúc này.',
        tone: 'error',
      });
    }
  };

  const handleImportCsv = () => {
    setSystemNotice({
      visible: true,
      title: 'Nhập CSV',
      message: 'Đã thêm nút nhập CSV. Bản hiện tại đang chờ tích hợp bộ chọn file và parser để nhập dữ liệu tự động.',
      tone: 'info',
    });
  };

  const handleDeleteAccount = () => {
    setShowDeleteAccountConfirm(false);
    setSystemNotice({
      visible: true,
      title: 'Xóa tài khoản',
      message: 'Tính năng xóa tài khoản đang được hoàn thiện để đáp ứng đầy đủ yêu cầu bảo mật và pháp lý.',
      tone: 'info',
    });
  };

  if (!user) {
    return (
      <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.safe}>
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyTitle}>Bạn chưa đăng nhập</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionTitle}>Hồ sơ cá nhân</Text>
        <View style={styles.profileHeader}>
          <LinearGradient
            colors={AVATAR_GRADIENTS[avatarGradientIndex]}
            style={styles.avatarCircle}
          >
            <Text style={styles.avatarTextLarge}>{initials}</Text>
          </LinearGradient>
          <Text style={styles.userNameHeader}>{name || 'Người dùng'}</Text>
          <Text style={styles.userEmailHeader}>{user.email}</Text>
          <TouchableOpacity style={styles.avatarEditBtn} onPress={handleEditAvatarStyle} activeOpacity={0.8} disabled={isSavingAvatarStyle}>
            {isSavingAvatarStyle ? (
              <ActivityIndicator size="small" color={Colors.brand.blue} />
            ) : (
              <MaterialCommunityIcons name="image-edit-outline" size={16} color={Colors.brand.blue} />
            )}
            <Text style={styles.avatarEditBtnText}>Chỉnh sửa ảnh đại diện</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.surfaceCard}>
          <View style={styles.inputBox}>
            <Text style={styles.label}>Tên hiển thị</Text>
            <TextInput
              value={name}
              onChangeText={(value) => {
                setName(value);
                if (profileFeedback.visible) {
                  setProfileFeedback((prev) => ({ ...prev, visible: false }));
                }
              }}
              style={styles.textInput}
              placeholder="Nhập tên hiển thị"
              placeholderTextColor="#A1A1A1"
            />
          </View>
          <View style={styles.lineDivider} />
          <View style={styles.inputBox}>
            <Text style={styles.label}>Email (Cố định)</Text>
            <Text style={styles.disabledText}>{user.email}</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.btnSave} onPress={handleSave} disabled={isSavingProfile} activeOpacity={0.8}>
          {isSavingProfile ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.btnSaveText}>Cập nhật thông tin</Text>
          )}
        </TouchableOpacity>

        {profileFeedback.visible && (
          <View
            style={[
              styles.feedback,
              profileFeedback.tone === 'success' && styles.feedbackSuccess,
              profileFeedback.tone === 'error' && styles.feedbackError,
              profileFeedback.tone === 'warning' && styles.feedbackWarning,
              profileFeedback.tone === 'info' && styles.feedbackInfo,
            ]}
          >
            <Text
              style={[
                styles.feedbackText,
                profileFeedback.tone === 'success' && styles.feedbackTextSuccess,
                profileFeedback.tone === 'error' && styles.feedbackTextError,
                profileFeedback.tone === 'warning' && styles.feedbackTextWarning,
                profileFeedback.tone === 'info' && styles.feedbackTextInfo,
              ]}
            >
              {profileFeedback.message}
            </Text>
          </View>
        )}

        <Text style={[styles.sectionTitle, styles.sectionGap]}>Quản lý chi tiêu</Text>
        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statLabelText}>Tổng tài sản hiện tại</Text>
            <Text style={styles.assetValue}>{formatCurrencyFull(getTotalBalance())}</Text>
          </View>
          <View style={styles.metaRow}>
            <View style={styles.metaPill}>
              <MaterialCommunityIcons name="wallet-outline" size={14} color={Colors.brand.blue} />
              <Text style={styles.metaPillText}>{wallets.length} ví</Text>
            </View>
            <View style={styles.metaPill}>
              <MaterialCommunityIcons name="calendar-check-outline" size={14} color={Colors.brand.blue} />
              <Text style={styles.metaPillText}>Từ {memberSince}</Text>
            </View>
          </View>
        </View>

        <TouchableOpacity style={styles.btnSecondary} onPress={handleExportData} activeOpacity={0.8}>
          <MaterialCommunityIcons name="file-export-outline" size={18} color={Colors.brand.blue} />
          <Text style={styles.btnSecondaryText}>Xuất dữ liệu CSV</Text>
        </TouchableOpacity>

        <View style={styles.csvActionRow}>
          <TouchableOpacity style={[styles.btnSecondary, styles.csvActionBtn]} onPress={handleDownloadTemplate} activeOpacity={0.8}>
            <MaterialCommunityIcons name="file-download-outline" size={18} color={Colors.brand.blue} />
            <Text style={styles.btnSecondaryText}>Tải mẫu CSV</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.btnSecondary, styles.csvActionBtn]} onPress={handleImportCsv} activeOpacity={0.8}>
            <MaterialCommunityIcons name="file-upload-outline" size={18} color={Colors.brand.blue} />
            <Text style={styles.btnSecondaryText}>Nhập CSV</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>Thiết lập ứng dụng</Text>
        <View style={styles.surfaceCard}>
          <TouchableOpacity style={styles.listRow} onPress={handleExportData} activeOpacity={0.8}>
            <MaterialCommunityIcons name="database-export-outline" size={22} color={Colors.income} />
            <Text style={styles.listText}>Xuất dữ liệu (Excel)</Text>
            <MaterialCommunityIcons name="chevron-right" size={20} color="#CCC" />
          </TouchableOpacity>
        </View>

        <Text style={[styles.sectionTitle, styles.sectionGap]}>Bảo mật</Text>
        <View style={styles.surfaceCard}>
          <View style={styles.passwordRow}>
            <TextInput
              value={currentPassword}
              onChangeText={(value) => {
                setCurrentPassword(value);
                if (passwordFeedback.visible) {
                  setPasswordFeedback((prev) => ({ ...prev, visible: false }));
                }
              }}
              placeholder="Mật khẩu hiện tại"
              placeholderTextColor="#A1A1A1"
              secureTextEntry={!showCurrentPassword}
              style={styles.flexInput}
            />
            <TouchableOpacity onPress={() => setShowCurrentPassword(!showCurrentPassword)} activeOpacity={0.7}>
              <MaterialCommunityIcons name={showCurrentPassword ? 'eye' : 'eye-off'} size={20} color="#999" />
            </TouchableOpacity>
          </View>

          <View style={styles.lineDivider} />

          <View style={styles.passwordRow}>
            <TextInput
              value={newPassword}
              onChangeText={(value) => {
                setNewPassword(value);
                if (passwordFeedback.visible) {
                  setPasswordFeedback((prev) => ({ ...prev, visible: false }));
                }
              }}
              placeholder="Mật khẩu mới"
              placeholderTextColor="#A1A1A1"
              secureTextEntry={!showNewPassword}
              style={styles.flexInput}
            />
            <TouchableOpacity onPress={() => setShowNewPassword(!showNewPassword)} activeOpacity={0.7}>
              <MaterialCommunityIcons name={showNewPassword ? 'eye' : 'eye-off'} size={20} color="#999" />
            </TouchableOpacity>
          </View>

          <View style={styles.lineDivider} />

          <View style={styles.passwordRow}>
            <TextInput
              value={confirmPassword}
              onChangeText={(value) => {
                setConfirmPassword(value);
                if (passwordFeedback.visible) {
                  setPasswordFeedback((prev) => ({ ...prev, visible: false }));
                }
              }}
              placeholder="Nhập lại mật khẩu mới"
              placeholderTextColor="#A1A1A1"
              secureTextEntry={!showConfirmPassword}
              style={styles.flexInput}
            />
            <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)} activeOpacity={0.7}>
              <MaterialCommunityIcons name={showConfirmPassword ? 'eye' : 'eye-off'} size={20} color="#999" />
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity style={styles.btnSecondary} onPress={handleChangePassword} disabled={isChangingPassword} activeOpacity={0.8}>
          {isChangingPassword ? (
            <ActivityIndicator color={Colors.brand.blue} />
          ) : (
            <Text style={styles.btnSecondaryText}>Đổi mật khẩu</Text>
          )}
        </TouchableOpacity>

        {passwordFeedback.visible && (
          <View
            style={[
              styles.feedback,
              passwordFeedback.tone === 'success' && styles.feedbackSuccess,
              passwordFeedback.tone === 'error' && styles.feedbackError,
              passwordFeedback.tone === 'warning' && styles.feedbackWarning,
            ]}
          >
            <Text
              style={[
                styles.feedbackText,
                passwordFeedback.tone === 'success' && styles.feedbackTextSuccess,
                passwordFeedback.tone === 'error' && styles.feedbackTextError,
                passwordFeedback.tone === 'warning' && styles.feedbackTextWarning,
              ]}
            >
              {passwordFeedback.message}
            </Text>
          </View>
        )}

        <TouchableOpacity
          style={styles.btnDanger}
          onPress={() => setShowDeleteAccountConfirm(true)}
          disabled={isLoading}
          activeOpacity={0.8}
        >
          <MaterialCommunityIcons name="account-remove-outline" size={18} color={Colors.error} />
          <Text style={styles.btnDangerText}>Xóa tài khoản</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.btnLogout} onPress={handleLogout} disabled={isLoading} activeOpacity={0.8}>
          <MaterialCommunityIcons name="power" size={20} color={Colors.error} />
          <Text style={styles.btnLogoutText}>Đăng xuất tài khoản</Text>
        </TouchableOpacity>

          <Text style={[styles.sectionTitle, { color: Colors.error, marginTop: 20 }]}>Khu vực nguy hiểm</Text>
          <View style={[styles.surfaceCard, styles.dangerCard]}>
            <TouchableOpacity style={styles.listRow} onPress={() => setShowDeleteAccountConfirm(true)} activeOpacity={0.8}>
              <MaterialCommunityIcons name="account-remove-outline" size={22} color={Colors.error} />
              <Text style={[styles.listText, styles.dangerText]}>Xóa tài khoản</Text>
            </TouchableOpacity>
          </View>
      </ScrollView>

      <CustomAlertModal
        visible={showLogoutConfirm}
        mode="confirm"
        title="Đăng xuất"
        message="Bạn có chắc muốn đăng xuất khỏi tài khoản hiện tại?"
        tone="warning"
        confirmText="Đăng xuất"
        cancelText="Ở lại"
        onCancel={() => setShowLogoutConfirm(false)}
        onConfirm={() => {
          setShowLogoutConfirm(false);
          logout();
        }}
      />

      <CustomAlertModal
        visible={showDeleteAccountConfirm}
        mode="confirm"
        title="Xóa tài khoản"
        message="Bạn chuẩn bị xóa tài khoản. Hành động này sẽ cần xác minh bổ sung và có thể không thể hoàn tác."
        tone="error"
        confirmText="Tiếp tục"
        cancelText="Hủy"
        onCancel={() => setShowDeleteAccountConfirm(false)}
        onConfirm={handleDeleteAccount}
      />

      <CustomAlertModal
        visible={systemNotice.visible}
        mode="notify"
        title={systemNotice.title}
        message={systemNotice.message}
        tone={systemNotice.tone}
        confirmText="Đã hiểu"
        onCancel={() => setSystemNotice((prev) => ({ ...prev, visible: false }))}
        onConfirm={() => setSystemNotice((prev) => ({ ...prev, visible: false }))}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F8F9FB' },
  content: { padding: 20, paddingBottom: 40 },

  profileHeader: { alignItems: 'center', marginBottom: 20 },
  avatarCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
    shadowColor: Colors.brand.purple,
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
  },
  avatarTextLarge: { color: '#fff', fontSize: 32, fontWeight: 'bold' },
  userNameHeader: { ...Typography.h3, color: Colors.text.primary },
  userEmailHeader: { ...Typography.body, color: Colors.text.secondary, marginTop: 4 },
  avatarEditBtn: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    height: 34,
    borderRadius: 999,
    backgroundColor: `${Colors.brand.blue}14`,
    borderWidth: 1,
    borderColor: `${Colors.brand.blue}35`,
  },
  avatarEditBtnText: {
    ...Typography.smallBold,
    color: Colors.brand.blue,
  },

  statsRow: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
  },
  statItem: { gap: 4 },
  statLabelText: { ...Typography.xs, color: Colors.text.secondary },
  assetValue: {
    ...Typography.h3,
    color: Colors.text.primary,
  },
  metaRow: {
    marginTop: 10,
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: `${Colors.brand.blue}12`,
    borderWidth: 1,
    borderColor: `${Colors.brand.blue}30`,
    borderRadius: 999,
    paddingHorizontal: 10,
    height: 30,
  },
  metaPillText: {
    ...Typography.xs,
    color: Colors.brand.blue,
  },

  sectionTitle: { ...Typography.smallBold, color: Colors.text.secondary, marginBottom: 10, marginLeft: 5 },
  sectionGap: { marginTop: 25 },
  surfaceCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    paddingHorizontal: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  inputBox: { paddingVertical: 12 },
  label: { ...Typography.xs, color: Colors.text.secondary, marginBottom: 4 },
  textInput: { ...Typography.body, color: Colors.text.primary, height: 30, padding: 0 },
  disabledText: { ...Typography.body, color: Colors.text.disabled },
  lineDivider: { height: 1, backgroundColor: '#F5F5F5' },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    gap: 10,
  },
  listText: {
    ...Typography.body,
    color: Colors.text.primary,
    flex: 1,
  },
  subValue: {
    ...Typography.smallBold,
    color: Colors.text.secondary,
    marginRight: 2,
  },
  dangerCard: {
    borderColor: '#FFD6D6',
  },
  dangerText: {
    color: Colors.error,
  },

  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    ...Typography.bodyBold,
    color: Colors.text.secondary,
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 55,
  },
  flexInput: { flex: 1, ...Typography.body, color: Colors.text.primary },

  btnSave: {
    backgroundColor: Colors.brand.purple,
    borderRadius: 12,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 15,
  },
  btnSaveText: { color: '#fff', ...Typography.bodyBold },

  btnSecondary: {
    borderWidth: 1,
    borderColor: Colors.brand.blue,
    borderRadius: 12,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  btnSecondaryText: { color: Colors.brand.blue, ...Typography.bodyBold },
  csvActionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  csvActionBtn: {
    flex: 1,
    marginTop: 10,
  },

  btnDanger: {
    marginTop: 12,
    borderWidth: 1,
    borderColor: `${Colors.error}45`,
    backgroundColor: `${Colors.error}12`,
    borderRadius: 12,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  btnDangerText: {
    ...Typography.bodyBold,
    color: Colors.error,
  },

  btnLogout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 40,
    paddingBottom: 20,
  },
  btnLogoutText: { color: Colors.error, ...Typography.bodyBold, marginLeft: 8 },

  feedback: {
    marginTop: 10,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  feedbackSuccess: {
    backgroundColor: Colors.successLight,
    borderColor: `${Colors.success}55`,
  },
  feedbackError: {
    backgroundColor: Colors.errorLight,
    borderColor: `${Colors.error}55`,
  },
  feedbackWarning: {
    backgroundColor: Colors.warningLight,
    borderColor: `${Colors.warning}55`,
  },
  feedbackInfo: {
    backgroundColor: Colors.infoLight,
    borderColor: `${Colors.info}55`,
  },
  feedbackText: {
    ...Typography.smallBold,
    lineHeight: 18,
  },
  feedbackTextSuccess: { color: Colors.success },
  feedbackTextError: { color: Colors.error },
  feedbackTextWarning: { color: Colors.warning },
  feedbackTextInfo: { color: Colors.info },
});

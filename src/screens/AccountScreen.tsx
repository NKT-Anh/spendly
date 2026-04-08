import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useMemo, useState } from 'react';
import {
    ActivityIndicator,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CustomAlertModal } from '../components/CustomAlertModal';
import { BorderRadius, Colors, Spacing, Typography } from '../constants/colors';
import { useWallets } from '../hooks/useWallets';
import { useAuthStore } from '../store/authStore';

export const AccountScreen: React.FC = () => {
  const { user, isLoading, updateProfile, changePassword, logout } = useAuthStore();
  const { wallets } = useWallets();
  const [name, setName] = useState(user?.name ?? '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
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
      await updateProfile({ name: trimmed });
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
    <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={Colors.brand.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.heroCard}>
          <View style={styles.avatarWrap}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <View style={styles.heroInfo}>
            <Text style={styles.heroName}>{name || 'Người dùng'}</Text>
            <Text style={styles.heroEmail}>{user.email}</Text>
          </View>
        </LinearGradient>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <MaterialCommunityIcons name="calendar-check-outline" size={18} color={Colors.brand.blue} />
            <Text style={styles.statLabel}>Tham gia</Text>
            <Text style={styles.statValue}>{memberSince}</Text>
          </View>
          <View style={styles.statCard}>
            <MaterialCommunityIcons name="wallet-outline" size={18} color={Colors.income} />
            <Text style={styles.statLabel}>Số ví</Text>
            <Text style={styles.statValue}>{wallets.length}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Thông tin tài khoản</Text>

          <View style={styles.inputWrap}>
            <Text style={styles.inputLabel}>Tên hiển thị</Text>
            <TextInput
              value={name}
              onChangeText={(value) => {
                setName(value);
                if (profileFeedback.visible) {
                  setProfileFeedback((prev) => ({ ...prev, visible: false }));
                }
              }}
              placeholder="Nhập tên hiển thị"
              style={styles.input}
              placeholderTextColor={Colors.text.disabled}
            />
          </View>

          <View style={styles.inputWrap}>
            <Text style={styles.inputLabel}>Email</Text>
            <View style={styles.readOnlyField}>
              <Text style={styles.readOnlyText}>{user.email}</Text>
            </View>
          </View>

          <TouchableOpacity style={styles.primaryBtn} onPress={handleSave} disabled={isSavingProfile} activeOpacity={0.9}>
            {isSavingProfile ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <>
                <MaterialCommunityIcons name="content-save-outline" size={18} color="#fff" />
                <Text style={styles.primaryBtnText}>Lưu thay đổi</Text>
              </>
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
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Thay đổi mật khẩu</Text>

          <View style={styles.inputWrap}>
            <Text style={styles.inputLabel}>Mật khẩu hiện tại</Text>
            <View style={styles.passwordInputWrap}>
              <TextInput
                value={currentPassword}
                onChangeText={(value) => {
                  setCurrentPassword(value);
                  if (passwordFeedback.visible) {
                    setPasswordFeedback((prev) => ({ ...prev, visible: false }));
                  }
                }}
                placeholder="Nhập mật khẩu hiện tại"
                secureTextEntry={!showCurrentPassword}
                style={styles.passwordInput}
                placeholderTextColor={Colors.text.disabled}
              />
              <TouchableOpacity onPress={() => setShowCurrentPassword(!showCurrentPassword)} activeOpacity={0.7}>
                <MaterialCommunityIcons
                  name={showCurrentPassword ? 'eye' : 'eye-off'}
                  size={18}
                  color={Colors.text.secondary}
                />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.inputWrap}>
            <Text style={styles.inputLabel}>Mật khẩu mới</Text>
            <View style={styles.passwordInputWrap}>
              <TextInput
                value={newPassword}
                onChangeText={(value) => {
                  setNewPassword(value);
                  if (passwordFeedback.visible) {
                    setPasswordFeedback((prev) => ({ ...prev, visible: false }));
                  }
                }}
                placeholder="Nhập mật khẩu mới (tối thiểu 6 ký tự)"
                secureTextEntry={!showNewPassword}
                style={styles.passwordInput}
                placeholderTextColor={Colors.text.disabled}
              />
              <TouchableOpacity onPress={() => setShowNewPassword(!showNewPassword)} activeOpacity={0.7}>
                <MaterialCommunityIcons
                  name={showNewPassword ? 'eye' : 'eye-off'}
                  size={18}
                  color={Colors.text.secondary}
                />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.inputWrap}>
            <Text style={styles.inputLabel}>Xác nhận mật khẩu</Text>
            <View style={styles.passwordInputWrap}>
              <TextInput
                value={confirmPassword}
                onChangeText={(value) => {
                  setConfirmPassword(value);
                  if (passwordFeedback.visible) {
                    setPasswordFeedback((prev) => ({ ...prev, visible: false }));
                  }
                }}
                placeholder="Nhập lại mật khẩu mới"
                secureTextEntry={!showConfirmPassword}
                style={styles.passwordInput}
                placeholderTextColor={Colors.text.disabled}
              />
              <TouchableOpacity onPress={() => setShowConfirmPassword(!showConfirmPassword)} activeOpacity={0.7}>
                <MaterialCommunityIcons
                  name={showConfirmPassword ? 'eye' : 'eye-off'}
                  size={18}
                  color={Colors.text.secondary}
                />
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity style={styles.secondaryBtn} onPress={handleChangePassword} disabled={isChangingPassword} activeOpacity={0.9}>
            {isChangingPassword ? (
              <ActivityIndicator size="small" color={Colors.brand.blue} />
            ) : (
              <>
                <MaterialCommunityIcons name="lock-reset" size={18} color={Colors.brand.blue} />
                <Text style={styles.secondaryBtnText}>Cập nhật mật khẩu</Text>
              </>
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
        </View>

        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} disabled={isLoading} activeOpacity={0.9}>
          <MaterialCommunityIcons name="logout" size={18} color={Colors.error} />
          <Text style={styles.logoutText}>Đăng xuất</Text>
        </TouchableOpacity>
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
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.bg.primary,
  },
  content: {
    padding: Spacing.md,
    paddingBottom: 120,
    gap: Spacing.md,
  },
  heroCard: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  avatarWrap: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    ...Typography.h2,
    color: '#fff',
  },
  heroInfo: {
    flex: 1,
  },
  heroName: {
    ...Typography.bodyBold,
    color: '#fff',
    fontSize: 18,
  },
  heroEmail: {
    ...Typography.small,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 2,
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.bg.secondary,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border.default,
    padding: Spacing.sm,
    gap: 4,
  },
  statLabel: {
    ...Typography.xs,
    color: Colors.text.secondary,
  },
  statValue: {
    ...Typography.smallBold,
    color: Colors.text.primary,
  },
  section: {
    backgroundColor: Colors.bg.secondary,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border.default,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  sectionTitle: {
    ...Typography.bodyBold,
    color: Colors.text.primary,
  },
  inputWrap: {
    gap: 6,
  },
  inputLabel: {
    ...Typography.small,
    color: Colors.text.secondary,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.border.default,
    backgroundColor: Colors.bg.primary,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.sm,
    height: 44,
    color: Colors.text.primary,
    ...Typography.body,
  },
  readOnlyField: {
    borderWidth: 1,
    borderColor: Colors.border.default,
    backgroundColor: Colors.bg.tertiary,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.sm,
    height: 44,
    justifyContent: 'center',
  },
  readOnlyText: {
    ...Typography.body,
    color: Colors.text.secondary,
  },
  primaryBtn: {
    marginTop: 4,
    height: 44,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.brand.purple,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  primaryBtnText: {
    ...Typography.smallBold,
    color: '#fff',
  },
  logoutBtn: {
    height: 44,
    borderRadius: BorderRadius.full,
    backgroundColor: `${Colors.error}15`,
    borderWidth: 1,
    borderColor: `${Colors.error}45`,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  logoutText: {
    ...Typography.smallBold,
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
  passwordInputWrap: {
    borderWidth: 1,
    borderColor: Colors.border.default,
    backgroundColor: Colors.bg.primary,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.sm,
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  passwordInput: {
    flex: 1,
    color: Colors.text.primary,
    ...Typography.body,
    height: '100%',
  },
  secondaryBtn: {
    marginTop: 4,
    height: 44,
    borderRadius: BorderRadius.full,
    backgroundColor: `${Colors.brand.blue}15`,
    borderWidth: 1,
    borderColor: `${Colors.brand.blue}45`,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  secondaryBtnText: {
    ...Typography.smallBold,
    color: Colors.brand.blue,
  },
  feedback: {
    marginTop: 10,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.sm,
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

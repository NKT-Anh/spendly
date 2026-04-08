import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { Colors, Spacing } from '../constants/colors';
import { useAuthStore } from '../store/authStore';

type Tab = 'login' | 'register';
const { width: SCREEN_WIDTH } = Dimensions.get('window');
const REMEMBER_CREDENTIALS_KEY = 'spendly.rememberCredentials.v1';

const firebaseErrorMessages: Record<string, string> = {
  'auth/user-not-found': 'Không tìm thấy tài khoản',
  'auth/wrong-password': 'Mật khẩu không chính xác',
  'auth/invalid-credential': 'Email hoặc mật khẩu không chính xác',
  'auth/email-already-in-use': 'Email đã được sử dụng',
  'auth/invalid-email': 'Email không hợp lệ',
  'auth/weak-password': 'Mật khẩu quá yếu (ít nhất 6 ký tự)',
  'auth/too-many-requests': 'Bạn thao tác quá nhiều lần, vui lòng thử lại sau',
};

// ===========================
// InputField nâng cấp (có Focus State)
// ===========================
interface InputFieldProps {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'email-address' | 'numeric' | 'phone-pad';
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  icon?: keyof typeof Ionicons.glyphMap;
  error?: string;
}

const InputField: React.FC<InputFieldProps> = ({
  label, value, onChangeText, placeholder, secureTextEntry,
  keyboardType, autoCapitalize, icon, error,
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const isPassword = secureTextEntry;

  return (
    <View style={styles.inputGroup}>
      <Text style={[styles.inputLabel, isFocused && { color: '#4F83FD' }]}>{label}</Text>
      <View style={[
        styles.inputWrapper,
        isFocused && styles.inputWrapperFocused,
        error && { borderColor: Colors.error }
      ]}>
        {icon && (
          <Ionicons
            name={icon}
            size={18}
            color={isFocused ? '#4F83FD' : '#94A3B8'}
            style={{ marginRight: 12 }}
          />
        )}
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#CBD5E1"
          secureTextEntry={isPassword && !showPassword}
          keyboardType={keyboardType ?? 'default'}
          autoCapitalize={autoCapitalize ?? 'none'}
          autoCorrect={false}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
        />
        {isPassword && (
          <TouchableOpacity onPress={() => setShowPassword(!showPassword)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
            <Ionicons
              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
              size={18}
              color="#94A3B8"
            />
          </TouchableOpacity>
        )}
      </View>
      {error && <Text style={styles.inputError}>{error}</Text>}
    </View>
  );
};

export const LoginScreen: React.FC = () => {
  const [tab, setTab] = useState<Tab>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberPassword, setRememberPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [keyboardInset, setKeyboardInset] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resetFeedback, setResetFeedback] = useState<{
    visible: boolean;
    message: string;
    tone: 'success' | 'error' | 'warning';
  }>({
    visible: false,
    message: '',
    tone: 'success',
  });
  const [authFeedback, setAuthFeedback] = useState<{
    visible: boolean;
    message: string;
    tone: 'error' | 'warning';
  }>({
    visible: false,
    message: '',
    tone: 'error',
  });

  const { login, register, resetPassword } = useAuthStore();

  // Animation cho Tab trượt (Sliding Pill)
  const tabTranslateX = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(tabTranslateX, {
      toValue: tab === 'login' ? 4 : (SCREEN_WIDTH - Spacing.lg * 2) / 2,
      useNativeDriver: true,
    }).start();
    // Xóa lỗi khi chuyển tab
    setErrors({});
    setAuthFeedback((prev) => ({ ...prev, visible: false }));
  }, [tab]);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (event) => {
      setKeyboardInset(event.endCoordinates.height);
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardInset(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadRememberedCredentials = async () => {
      try {
        const stored = await AsyncStorage.getItem(REMEMBER_CREDENTIALS_KEY);
        if (!stored || !isMounted) return;

        const parsed = JSON.parse(stored) as { email?: string; password?: string };
        if (parsed.email && parsed.password) {
          setEmail(parsed.email);
          setPassword(parsed.password);
          setRememberPassword(true);
        }
      } catch {
        // Ignore invalid local cache and continue with empty fields.
      }
    };

    void loadRememberedCredentials();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleToggleRememberPassword = async () => {
    const nextValue = !rememberPassword;
    setRememberPassword(nextValue);

    if (!nextValue) {
      await AsyncStorage.removeItem(REMEMBER_CREDENTIALS_KEY);
    }
  };

  const handleTextChange = (field: string, value: string, setter: (v: string) => void) => {
    setter(value);
    if (field === 'email' && resetFeedback.visible) {
      setResetFeedback((prev) => ({ ...prev, visible: false }));
    }
    if (authFeedback.visible) {
      setAuthFeedback((prev) => ({ ...prev, visible: false }));
    }
    if (errors[field]) {
      const newErrors = { ...errors };
      delete newErrors[field];
      setErrors(newErrors);
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    const emailRegex = /\S+@\S+\.\S+/;

    if (!email) newErrors.email = 'Vui lòng nhập email';
    else if (!emailRegex.test(email)) newErrors.email = 'Email không đúng định dạng';

    if (!password) newErrors.password = 'Vui lòng nhập mật khẩu';
    else if (password.length < 6) newErrors.password = 'Mật khẩu phải từ 6 ký tự';

    if (tab === 'register') {
      if (!name) newErrors.name = 'Vui lòng nhập họ tên';
      if (password !== confirmPassword) newErrors.confirmPassword = 'Mật khẩu xác nhận không khớp';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    Keyboard.dismiss();
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      if (tab === 'login') {
        const normalizedEmail = email.trim();
        await login(normalizedEmail, password);

        if (rememberPassword) {
          await AsyncStorage.setItem(
            REMEMBER_CREDENTIALS_KEY,
            JSON.stringify({ email: normalizedEmail, password })
          );
        } else {
          await AsyncStorage.removeItem(REMEMBER_CREDENTIALS_KEY);
        }
      } else {
        await register(name.trim(), email.trim(), password);
      }
    } catch (e: any) {
      const message = firebaseErrorMessages[e.code] ?? 'Có lỗi xảy ra, vui lòng thử lại';
      setAuthFeedback({
        visible: true,
        message,
        tone: 'error',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    Keyboard.dismiss();
    const normalizedEmail = email.trim();

    if (!normalizedEmail) {
      setResetFeedback({
        visible: true,
        message: 'Vui lòng nhập email để nhận liên kết đặt lại mật khẩu.',
        tone: 'warning',
      });
      setAuthFeedback((prev) => ({ ...prev, visible: false }));
      return;
    }

    const emailRegex = /\S+@\S+\.\S+/;
    if (!emailRegex.test(normalizedEmail)) {
      setResetFeedback({
        visible: true,
        message: 'Email chưa đúng định dạng.',
        tone: 'warning',
      });
      setAuthFeedback((prev) => ({ ...prev, visible: false }));
      return;
    }

    try {
      await resetPassword(normalizedEmail);
      setResetFeedback({
        visible: true,
        message: 'Vui lòng kiểm tra mail để thiết lập mật khẩu mới',
        tone: 'success',
      });
    } catch (e: any) {
      const message = firebaseErrorMessages[e.code] ?? 'Không thể gửi email đặt lại mật khẩu';
      setResetFeedback({
        visible: true,
        message,
        tone: 'error',
      });
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={styles.safe}>

      <View style={styles.bgOverlay}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 8 : 0}
        >
          <ScrollView
            contentContainerStyle={[styles.scroll, { paddingBottom: Spacing.xxl + keyboardInset }]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Brand header */}
            <View style={styles.brandSection}>
              <View style={styles.logoContainer}>
                <Image
                  source={require('../../assets/images/icon.png')}
                  style={styles.logoImage}
                  resizeMode="contain"
                />
              </View>
              {/* <Text style={styles.brandName}>Spendly</Text> */}
              <Text style={styles.tagline}>Quản lý tài chính cá nhân dễ dàng</Text>
            </View>

            {/* Tab switcher (Modern Pill Style) */}
            <View style={styles.tabContainer}>
              <Animated.View style={[styles.tabActiveBg, { transform: [{ translateX: tabTranslateX }] }]} />
              <TouchableOpacity style={styles.tabItem} onPress={() => setTab('login')}>
                <Text style={[styles.tabText, tab === 'login' && styles.tabTextActive]}>Đăng nhập</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.tabItem} onPress={() => setTab('register')}>
                <Text style={[styles.tabText, tab === 'register' && styles.tabTextActive]}>Đăng ký</Text>
              </TouchableOpacity>
            </View>

            {/* Form */}
            <View style={styles.form}>
              {tab === 'register' && (
                <InputField
                  label="Họ tên"
                  value={name}
                  onChangeText={(v) => handleTextChange('name', v, setName)}
                  placeholder="Nguyễn Văn A"
                  icon="person-outline"
                  error={errors.name}
                />
              )}

              <InputField
                label="Email"
                value={email}
                onChangeText={(v) => handleTextChange('email', v, setEmail)}
                placeholder="example@gmail.com"
                keyboardType="email-address"
                icon="mail-outline"
                error={errors.email}
              />

              <View>
                <InputField
                  label="Mật khẩu"
                  value={password}
                  onChangeText={(v) => handleTextChange('password', v, setPassword)}
                  placeholder="••••••••"
                  secureTextEntry
                  icon="lock-closed-outline"
                  error={errors.password}
                />
                {tab === 'login' && (
                  <>
                    <View style={styles.loginActionsRow}>
                      <TouchableOpacity
                        style={styles.rememberWrap}
                        onPress={() => {
                          void handleToggleRememberPassword();
                        }}
                        activeOpacity={0.8}
                      >
                        <View
                          style={[
                            styles.rememberBox,
                            rememberPassword && styles.rememberBoxActive,
                          ]}
                        >
                          {rememberPassword && <Ionicons name="checkmark" size={14} color="#fff" />}
                        </View>
                        <Text style={styles.rememberText}>Nhớ mật khẩu</Text>
                      </TouchableOpacity>

                      <TouchableOpacity onPress={handleForgotPassword} style={styles.forgotBtn}>
                        <Text style={styles.forgotText}>Quên mật khẩu?</Text>
                      </TouchableOpacity>
                    </View>

                    {resetFeedback.visible && (
                      <View
                        style={[
                          styles.resetFeedback,
                          resetFeedback.tone === 'success' && styles.resetFeedbackSuccess,
                          resetFeedback.tone === 'error' && styles.resetFeedbackError,
                          resetFeedback.tone === 'warning' && styles.resetFeedbackWarning,
                        ]}
                      >
                        <Text
                          style={[
                            styles.resetFeedbackText,
                            resetFeedback.tone === 'success' && styles.resetFeedbackTextSuccess,
                            resetFeedback.tone === 'error' && styles.resetFeedbackTextError,
                            resetFeedback.tone === 'warning' && styles.resetFeedbackTextWarning,
                          ]}
                        >
                          {resetFeedback.message}
                        </Text>
                      </View>
                    )}
                  </>
                )}
              </View>

              {tab === 'register' && (
                <InputField
                  label="Xác nhận mật khẩu"
                  value={confirmPassword}
                  onChangeText={(v) => handleTextChange('confirmPassword', v, setConfirmPassword)}
                  placeholder="••••••••"
                  secureTextEntry
                  icon="shield-checkmark-outline"
                  error={errors.confirmPassword}
                />
              )}

              <LinearGradient
                colors={['#4F83FD', '#3B6BF0']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={[styles.submitBtn, {
                  ...Platform.select({
                    ios: { shadowColor: '#4F83FD', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.25, shadowRadius: 12 },
                    android: { elevation: 8 },
                  }),
                }]}
              >
                <Button
                  label={tab === 'login' ? 'Đăng nhập ngay' : 'Đăng ký ngay'}
                  onPress={handleSubmit}
                  isLoading={isSubmitting}
                  disabled={isSubmitting}
                />
              </LinearGradient>

              {authFeedback.visible && (
                <View
                  style={[
                    styles.authFeedback,
                    authFeedback.tone === 'error' ? styles.authFeedbackError : styles.authFeedbackWarning,
                  ]}
                >
                  <Text
                    style={[
                      styles.authFeedbackText,
                      authFeedback.tone === 'error' ? styles.authFeedbackTextError : styles.authFeedbackTextWarning,
                    ]}
                  >
                    {authFeedback.message}
                  </Text>
                </View>
              )}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>

    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#A5A6F6' },
  bgImage: { flex: 1 },
  bgOverlay: {
    flex: 1,
    backgroundColor: '#A5A6F6',
  },
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxl,
    paddingTop: 24
  },
  brandSection: { alignItems: 'center', marginBottom: 26 },
  logoContainer: {
    width: 100,
    height: 100,
    borderRadius: 20,
    // backgroundColor: 'rgba(255,255,255,0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16
  },
  logoImage: { width: 160, height: 160 },
  brandName: { fontSize: 32, fontWeight: '700', color: '#0F172A', letterSpacing: -0.5 },
  tagline: { fontSize: 14, fontWeight: '400', color: '#64748B', marginTop: 6 },

  // Tabs
  tabContainer: {
    flexDirection: 'row',
    height: 50,
    backgroundColor: 'rgba(232,238,248,0.5)',
    borderRadius: 14,
    padding: 4,
    marginBottom: 24,
  },
  tabActiveBg: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    width: (SCREEN_WIDTH - Spacing.xl * 2) / 2 - 4,
    backgroundColor: '#fff',
    borderRadius: 10,
    ...Platform.select({
      ios: { shadowColor: '#1B2A4A', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 6 },
      android: { elevation: 2 },
    }),
  },
  tabItem: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  tabText: { fontSize: 15, fontWeight: '600', color: '#64748B' },
  tabTextActive: { color: '#4F83FD' },

  // Form
  form: {
    gap: 20,
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    padding: 24,
    overflow: 'hidden',
    ...Platform.select({
      ios: { shadowColor: '#0F172A', shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.1, shadowRadius: 20 },
      android: { elevation: 5 },
    }),
  },
  inputGroup: { gap: 8 },
  inputLabel: { fontSize: 12, fontWeight: '600', color: '#475569', marginLeft: 0 },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.5)',
    borderRadius: 8,
    paddingHorizontal: 16,
    borderWidth: 0,
    borderBottomWidth: 1.5,
    borderBottomColor: '#E2E8F0',
  },
  inputWrapperFocused: {
    borderBottomColor: '#4F83FD',
    backgroundColor: 'rgba(255,255,255,0.7)',
  },
  input: { flex: 1, paddingVertical: 14, fontSize: 16, color: Colors.text.primary },
  inputError: { color: Colors.error, fontSize: 12, marginLeft: 4, marginTop: 2 },

  loginActionsRow: {
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rememberWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rememberBox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rememberBoxActive: {
    borderColor: '#4F83FD',
    backgroundColor: '#4F83FD',
  },
  rememberText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  forgotBtn: { alignSelf: 'flex-end' },
  forgotText: { color: '#4F83FD', fontWeight: '600', fontSize: 13 },
  resetFeedback: {
    marginTop: 10,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
  },
  resetFeedbackSuccess: {
    backgroundColor: 'rgba(16,185,129,0.1)',
    borderColor: 'rgba(16,185,129,0.3)',
  },
  resetFeedbackError: {
    backgroundColor: 'rgba(239,68,68,0.1)',
    borderColor: 'rgba(239,68,68,0.3)',
  },
  resetFeedbackWarning: {
    backgroundColor: 'rgba(245,158,11,0.1)',
    borderColor: 'rgba(245,158,11,0.3)',
  },
  resetFeedbackText: {
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 18,
  },
  resetFeedbackTextSuccess: { color: Colors.income },
  resetFeedbackTextError: { color: Colors.error },
  resetFeedbackTextWarning: { color: Colors.warning },
  authFeedback: {
    marginTop: 10,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
  },
  authFeedbackError: {
    backgroundColor: 'rgba(239,68,68,0.1)',
    borderColor: 'rgba(239,68,68,0.3)',
  },
  authFeedbackWarning: {
    backgroundColor: 'rgba(245,158,11,0.1)',
    borderColor: 'rgba(245,158,11,0.3)',
  },
  authFeedbackText: {
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 18,
  },
  authFeedbackTextError: { color: Colors.error },
  authFeedbackTextWarning: { color: Colors.warning },
  submitBtn: { marginTop: 16, height: 56, borderRadius: 14, overflow: 'hidden' },
});
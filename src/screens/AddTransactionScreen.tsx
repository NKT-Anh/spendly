// ============================================================
// SPENDLY - AddTransactionScreen (Premium Edition)
// Optimized: Safe Area, Dynamic Theming, Floating Footer
// ============================================================
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import dayjs from 'dayjs';
import * as ImagePicker from 'expo-image-picker';
import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../components/Button';
import { CustomAlertModal } from '../components/CustomAlertModal';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, getCategoryById } from '../constants/categories';
import { BorderRadius, Colors, Spacing, Typography } from '../constants/colors';
import { AddTxConfirmPayload, AddTxNotifyPayload, useAddTransaction } from '../hooks/useAddTransaction';
import { useWallets } from '../hooks/useWallets';
import { formatAmountInput } from '../utils/formatters';

type AlertState = {
  visible: boolean;
  mode: 'notify' | 'confirm';
  title: string;
  message: string;
  tone: 'info' | 'warning' | 'error' | 'success';
  confirmText: string;
  cancelText: string;
  onConfirm?: () => void;
  onCancel?: () => void;
};

export const AddTransactionScreen: React.FC = () => {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const [showWalletPicker, setShowWalletPicker] = useState(false);
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [walletPickerMessage, setWalletPickerMessage] = useState<string>('');
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [imagePickerVisible, setImagePickerVisible] = useState(false);
  const [alertState, setAlertState] = useState<AlertState>({
    visible: false,
    mode: 'notify',
    title: '',
    message: '',
    tone: 'info',
    confirmText: 'Đóng',
    cancelText: 'Hủy',
  });
  
  // Animation refs
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(30)).current;
  const keyboardLift = useRef(new Animated.Value(0)).current;

  const closeCustomAlert = () => {
    setAlertState((prev) => ({ ...prev, visible: false, onCancel: undefined, onConfirm: undefined }));
  };

  const showNotify = ({ title, message, tone = 'info' }: AddTxNotifyPayload) => {
    setAlertState({
      visible: true,
      mode: 'notify',
      title,
      message,
      tone,
      confirmText: 'Đã hiểu',
      cancelText: 'Hủy',
      onConfirm: closeCustomAlert,
      onCancel: closeCustomAlert,
    });
  };

  const showConfirm = (payload: AddTxConfirmPayload) =>
    new Promise<boolean>((resolve) => {
      setAlertState({
        visible: true,
        mode: 'confirm',
        title: payload.title,
        message: payload.message,
        tone: payload.tone ?? 'warning',
        confirmText: payload.confirmText ?? 'Đồng ý',
        cancelText: payload.cancelText ?? 'Hủy',
        onConfirm: () => {
          closeCustomAlert();
          resolve(true);
        },
        onCancel: () => {
          closeCustomAlert();
          resolve(false);
        },
      });
    });

  const { 
    form, 
    imageUri, 
    isSubmitting, 
    updateField, 
    setType, 
    setImageUri, 
    submit 
  } = useAddTransaction(
    () => navigation.goBack(),
    (wallet) => {
      // When insufficient balance detected, show wallet picker with message
      const amount = form.amount.replace(/[.,]/g, '');
      const numAmount = parseFloat(amount) || 0;
      setWalletPickerMessage(
        `Ví "${wallet.name}" không đủ số dư (${wallet.balance.toLocaleString('vi-VN')} ₫). Vui lòng chọn ví khác.`
      );
      setShowWalletPicker(true);
    },
    showNotify,
    showConfirm
  );
  const { wallets, selectedWalletId, selectWallet } = useWallets();
  const selectedCategory = getCategoryById(form.categoryId);
  const selectedWallet = wallets.find((w) => w.id === form.walletId);
  const walletAccentColor = selectedWallet?.color || Colors.brand.purple;
  const categoryOptions = form.type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
  const isIncome = form.type === 'income';

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 400, useNativeDriver: true }),
      Animated.spring(translateY, { toValue: 0, friction: 8, tension: 40, useNativeDriver: true }),
    ]).start();
  }, [opacity, translateY]);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (event) => {
      setIsKeyboardVisible(true);
      const nextKeyboardHeight = event.endCoordinates?.height ?? 0;
      setKeyboardHeight(nextKeyboardHeight);

      Animated.timing(keyboardLift, {
        toValue: -Math.min(nextKeyboardHeight * 0.6, 120),
        duration: Platform.OS === 'ios' ? 220 : 170,
        useNativeDriver: true,
      }).start();
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      setIsKeyboardVisible(false);
      setKeyboardHeight(0);

      Animated.timing(keyboardLift, {
        toValue: 0,
        duration: Platform.OS === 'ios' ? 220 : 170,
        useNativeDriver: true,
      }).start();
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [keyboardLift]);

  const today = dayjs().startOf('day');
  const selectedDate = dayjs(form.date).startOf('day');
  const isToday = selectedDate.isSame(today, 'day');
  const canGoNextDay = selectedDate.isBefore(today, 'day');
  const dateLabel = isToday ? 'Hôm nay' : dayjs(form.date).format('DD/MM/YYYY');

  const goPrevDay = () => {
    updateField('date', selectedDate.subtract(1, 'day').format('YYYY-MM-DD'));
  };

  const goNextDay = () => {
    if (!canGoNextDay) return;
    updateField('date', selectedDate.add(1, 'day').format('YYYY-MM-DD'));
  };
  
  // Dynamic color based on transaction type
  const themeColor = form.type === 'expense' ? Colors.expense : Colors.income;

  const pickFromLibrary = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Quyền truy cập', 'Hãy cấp quyền thư viện ảnh để chọn ảnh hóa đơn.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      quality: 0.6,
      allowsEditing: false,
    });
    if (!result.canceled) setImageUri(result.assets[0].uri);
  };

  const captureFromCamera = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Quyền camera', 'Hãy cấp quyền camera để chụp ảnh hóa đơn.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      quality: 0.6,
      allowsEditing: false,
    });
    if (!result.canceled) setImageUri(result.assets[0].uri);
  };

  const handlePickImage = () => {
    setImagePickerVisible(true);
  };

  const handleSelectWallet = (walletId: string) => {
    const selected = wallets.find((w) => w.id === walletId);
    if (!selected) return;
    selectWallet(walletId);
    updateField('walletId', selected.id);
    updateField('walletName', selected.name);
  };

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={styles.safeTop}>
        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.backBtnWrap}
            onPress={() => navigation.goBack()}
            activeOpacity={0.8}
          >
            <Ionicons name="chevron-back" size={20} color={Colors.text.primary} />
          </TouchableOpacity>

          <View style={styles.topTitleWrap}>
            <Text style={styles.topTitle}>{isIncome ? 'Thêm thu nhập' : 'Thêm chi tiêu'}</Text>
            <Text style={styles.topSubtitle}>Tạo giao dịch mới</Text>
          </View>

          <View style={styles.topRightPlaceholder} />
        </View>
      </SafeAreaView>

      <KeyboardAvoidingView 
        style={styles.flex} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top + 64 : 0}
      >
        <ScrollView 
          contentContainerStyle={[
            styles.scroll,
            {
              paddingBottom: isKeyboardVisible
                ? keyboardHeight + Spacing.md
                : 40,
            },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <Animated.View
            style={{
              opacity,
              transform: [{ translateY: Animated.add(translateY, keyboardLift) }],
            }}
          >
            
            <View style={styles.overviewCard}>
              <View style={styles.overviewTopRow}>
                <View style={styles.overviewImageWrap}>
                  <View style={styles.overviewImageSquare}>
                    {imageUri ? (
                      <Image source={{ uri: imageUri }} style={styles.previewImageSquare} resizeMode="contain" />
                    ) : (
                      <View style={styles.imagePlaceholder}>
                        <Ionicons name="image-outline" size={18} color={Colors.text.hint} />
                      </View>
                    )}
                  </View>
                  <TouchableOpacity style={styles.cameraCornerBtn} onPress={handlePickImage}>
                    <Ionicons name="camera" size={13} color="white" />
                  </TouchableOpacity>
                </View>

                <View style={styles.editTopInfoCol}>
                  <View style={styles.typeSwitcherCompact}>
                    <View style={styles.typeSwitchRow}>
                      <Text style={styles.typeSwitchLabel}>{isIncome ? 'Thu nhập' : 'Chi tiêu'}</Text>
                      <Switch
                        value={isIncome}
                        onValueChange={(value) => setType(value ? 'income' : 'expense')}
                        trackColor={{ false: `${Colors.expense}55`, true: `${Colors.income}55` }}
                        thumbColor={isIncome ? Colors.income : Colors.expense}
                        ios_backgroundColor={`${Colors.expense}55`}
                      />
                    </View>
                  </View>

                  <Text style={styles.metaLabel}>Danh mục</Text>
                  <TouchableOpacity style={styles.categoryDropdownBtn} onPress={() => setShowCategoryPicker(true)}>
                    <View style={styles.categoryDropdownLeft}>
                      <MaterialCommunityIcons
                        name={selectedCategory.icon as never}
                        size={16}
                        color={selectedCategory.color}
                      />
                      <Text style={[styles.categoryDropdownText, { color: selectedCategory.color }]}>
                        {selectedCategory.name}
                      </Text>
                    </View>
                    <Ionicons name="chevron-down" size={14} color={Colors.text.secondary} />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.detailsCardCompact}>
              <View style={styles.fieldRow}>
                <Ionicons name="create-outline" size={20} color={Colors.text.secondary} />
                <TextInput 
                  style={styles.fieldInput} 
                  placeholder="Ghi chú..." 
                  value={form.note} 
                  onChangeText={(v) => updateField('note', v)}
                  placeholderTextColor={Colors.text.hint}
                />
              </View>
              
              <View style={styles.divider} />
              
              <View style={styles.fieldRow}>
                <Ionicons name="calendar-outline" size={20} color={Colors.text.secondary} />
                <View style={styles.dateControls}>
                  <TouchableOpacity style={styles.dateArrowBtn} onPress={goPrevDay}>
                    <Ionicons name="chevron-back" size={18} color={Colors.text.secondary} />
                  </TouchableOpacity>

                  <Text style={styles.dateValue}>{dateLabel}</Text>

                  <TouchableOpacity
                    style={[styles.dateArrowBtn, !canGoNextDay && styles.dateArrowDisabled]}
                    onPress={goNextDay}
                    disabled={!canGoNextDay}
                  >
                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color={canGoNextDay ? Colors.text.secondary : Colors.text.disabled}
                    />
                  </TouchableOpacity>
                </View>
              </View>
              
              <View style={styles.divider} />
              
              <View style={styles.fieldRow}>
                <Ionicons name="wallet-outline" size={20} color={Colors.text.secondary} />
                <TouchableOpacity
                  style={[
                    styles.walletSelectBtn,
                    {
                      borderColor: walletAccentColor,
                      backgroundColor: Colors.bg.primary,
                    },
                  ]}
                  onPress={() => setShowWalletPicker(true)}
                >
                  <View style={[styles.walletOptionDot, { backgroundColor: selectedWallet?.color || Colors.brand.purple }]} />
                  <MaterialCommunityIcons
                    name={(selectedWallet?.icon || 'wallet') as never}
                    size={15}
                    color={walletAccentColor}
                  />
                  <Text style={[styles.walletSelectText, { color: walletAccentColor }]}>{form.walletName}</Text>
                  <Ionicons name="chevron-down" size={14} color={Colors.text.secondary} />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.overviewAmountRow}>
              <Text style={styles.metaLabel}>Số tiền</Text>
              <TextInput
                style={[styles.inputLarge, styles.editAmountInput, { color: themeColor }]}
                placeholder="0"
                keyboardType="numeric"
                value={form.amount}
                onChangeText={(v) => updateField('amount', formatAmountInput(v))}
                placeholderTextColor={Colors.text.hint}
                autoFocus
              />
            </View>

            </View>

          </Animated.View>
        </ScrollView>

        {/* 7. Premium Floating Footer: Fix bị đè bởi thanh điều hướng */}
        {!isKeyboardVisible && (
          <View style={[
            styles.bottomActions,
            { paddingBottom: Math.max(insets.bottom, Spacing.md) }
          ]}>
            <Button
              label="Lưu giao dịch"
              onPress={submit}
              isLoading={isSubmitting}
              variant="primary"
              size="lg"
              style={styles.saveButton}
              textStyle={styles.saveButtonText}
            />
          </View>
        )}
      </KeyboardAvoidingView>

      <Modal visible={showWalletPicker} transparent animationType="fade" onRequestClose={() => {
        setShowWalletPicker(false);
        setWalletPickerMessage('');
      }}>
        <TouchableOpacity activeOpacity={1} style={styles.walletPickerOverlay} onPress={() => {
          setShowWalletPicker(false);
          setWalletPickerMessage('');
        }}>
          <TouchableOpacity activeOpacity={1} style={styles.walletPickerCard} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.walletPickerTitle}>Chọn tài khoản thanh toán</Text>
            {walletPickerMessage && (
              <View style={styles.walletPickerMessage}>
                <Ionicons name="warning-outline" size={16} color={Colors.expense} />
                <Text style={styles.walletPickerMessageText}>{walletPickerMessage}</Text>
              </View>
            )}
            <ScrollView style={styles.walletPickerList} showsVerticalScrollIndicator={false}>
              {wallets.map((wallet) => {
                const isSelected = wallet.id === selectedWalletId;
                const amount = form.amount.replace(/[.,]/g, '');
                const numAmount = parseFloat(amount) || 0;
                const hasInsufficientBalance = form.type === 'expense' && numAmount > wallet.balance;
                return (
                  <TouchableOpacity
                    key={wallet.id}
                    style={[styles.walletPickerItem, isSelected && styles.walletPickerItemActive]}
                    onPress={() => {
                      handleSelectWallet(wallet.id);
                      setShowWalletPicker(false);
                      setWalletPickerMessage('');
                    }}
                  >
                    <View style={styles.walletOptionRow}>
                      <View style={[styles.walletOptionDot, { backgroundColor: wallet.color || Colors.brand.purple }]} />
                      <MaterialCommunityIcons
                        name={(wallet.icon || 'wallet') as never}
                        size={15}
                        color={wallet.color || Colors.brand.purple}
                      />
                      <View style={styles.walletInfoColumn}>
                        <Text style={[
                          styles.walletPickerName,
                          isSelected && styles.walletPickerNameSelected,
                          hasInsufficientBalance && styles.walletPickerNameInsufficent
                        ]}>
                          {wallet.name}
                        </Text>
                        <Text style={[
                          styles.walletPickerBalance,
                          isSelected && styles.walletPickerBalanceSelected,
                          hasInsufficientBalance && styles.walletPickerBalanceInsufficent
                        ]}>
                          {wallet.balance.toLocaleString('vi-VN')} ₫
                        </Text>
                      </View>
                    </View>
                    {isSelected && <Ionicons name="checkmark-circle" size={18} color={Colors.brand.purple} />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      <Modal visible={showCategoryPicker} transparent animationType="fade" onRequestClose={() => setShowCategoryPicker(false)}>
        <TouchableOpacity activeOpacity={1} style={styles.walletPickerOverlay} onPress={() => setShowCategoryPicker(false)}>
          <TouchableOpacity activeOpacity={1} style={styles.walletPickerCard} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.walletPickerTitle}>Chọn danh mục</Text>
            <ScrollView style={styles.walletPickerList} showsVerticalScrollIndicator={false}>
              {categoryOptions.map((category) => {
                const isSelected = category.id === form.categoryId;
                return (
                  <TouchableOpacity
                    key={category.id}
                    style={[styles.walletPickerItem, isSelected && styles.walletPickerItemActive]}
                    onPress={() => {
                      updateField('categoryId', category.id);
                      setShowCategoryPicker(false);
                    }}
                  >
                    <View style={styles.categoryOptionRow}>
                      <MaterialCommunityIcons
                        name={category.icon as never}
                        size={16}
                        color={category.color}
                        style={styles.categoryOptionIcon}
                      />
                      <Text style={styles.walletPickerName}>{category.name}</Text>
                    </View>
                    {isSelected && <Ionicons name="checkmark-circle" size={18} color={Colors.brand.purple} />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      <CustomAlertModal
        visible={alertState.visible}
        mode={alertState.mode}
        title={alertState.title}
        message={alertState.message}
        tone={alertState.tone}
        confirmText={alertState.confirmText}
        cancelText={alertState.cancelText}
        onConfirm={alertState.onConfirm}
        onCancel={alertState.onCancel}
      />

      <CustomAlertModal
        visible={imagePickerVisible}
        mode="options"
        tone="info"
        title="Chọn ảnh hóa đơn"
        message="Bạn muốn lấy ảnh từ đâu?"
        onCancel={() => setImagePickerVisible(false)}
        options={[
          { text: 'Thư viện', onPress: () => { setImagePickerVisible(false); void pickFromLibrary(); } },
          { text: 'Chụp ảnh', onPress: () => { setImagePickerVisible(false); void captureFromCamera(); } },
          { text: 'Hủy', style: 'cancel', onPress: () => setImagePickerVisible(false) },
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg.primary },
  safeTop: { backgroundColor: Colors.bg.primary },
  topBar: {
    height: 64,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
  },
  backBtnWrap: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.bg.secondary,
    borderWidth: 1,
    borderColor: Colors.border.default,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
      },
      android: { elevation: 3 },
    }),
  },
  topTitleWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: {
    ...Typography.bodyBold,
    color: Colors.text.primary,
    fontSize: 18,
  },
  topSubtitle: {
    ...Typography.xs,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  topRightPlaceholder: {
    width: 42,
    height: 42,
  },
  flex: { flex: 1 },
  scroll: { paddingBottom: 40 },
  
  overviewCard: {
    marginHorizontal: Spacing.xl,
    marginTop: Spacing.md,
    backgroundColor: Colors.bg.secondary,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border.default,
    padding: Spacing.md,
  },
  overviewTopRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    alignItems: 'center',
  },
  overviewImageWrap: {
    width: 132,
    height: 132,
    position: 'relative',
  },
  overviewImageSquare: {
    width: '100%',
    height: '100%',
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.bg.tertiary,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imagePlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraCornerBtn: {
    position: 'absolute',
    right: 6,
    top: 6,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(31, 41, 55, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  editTopInfoCol: {
    flex: 1,
    gap: 6,
  },
  typeSwitcherCompact: {
    backgroundColor: Colors.bg.tertiary,
    borderRadius: BorderRadius.full,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  typeSwitchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  typeSwitchLabel: {
    ...Typography.smallBold,
    color: Colors.text.primary,
  },
  metaLabel: { ...Typography.xs, color: Colors.text.secondary },
  categoryDropdownBtn: {
    height: 38,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.bg.primary,
    borderWidth: 1,
    borderColor: Colors.border.default,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  categoryDropdownLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  categoryDropdownText: { ...Typography.smallBold, color: Colors.text.primary },
  
  detailsCardCompact: {
    backgroundColor: Colors.bg.primary,
    borderWidth: 1,
    borderColor: Colors.border.default,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    marginTop: Spacing.md,
  },
  fieldRow: { flexDirection: 'row', alignItems: 'center', height: 60, gap: 12 },
  fieldInput: { flex: 1, ...Typography.body, color: Colors.text.primary },
  divider: { height: 1, backgroundColor: Colors.border.default },
  dateControls: { flexDirection: 'row', alignItems: 'center', marginLeft: 'auto', gap: 8 },
  dateArrowBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.bg.tertiary,
  },
  dateArrowDisabled: { backgroundColor: Colors.bg.secondary },
  dateValue: { ...Typography.bodyBold, color: Colors.text.primary, minWidth: 88, textAlign: 'center' },
  walletSelectBtn: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.bg.tertiary,
    borderWidth: 1,
    borderColor: Colors.border.default,
    borderRadius: BorderRadius.full,
    paddingHorizontal: 10,
    height: 32,
  },
  walletSelectText: { ...Typography.smallBold, color: Colors.text.primary },
  walletOptionRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  walletOptionDot: { width: 8, height: 8, borderRadius: 4 },
  overviewAmountRow: {
    marginTop: Spacing.md,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border.default,
    alignItems: 'flex-start',
    gap: 2,
  },
  inputLarge: { fontSize: 40, fontWeight: '800', minWidth: 160, textAlign: 'left' },
  editAmountInput: { width: '100%' },
  previewImageSquare: { width: '100%', height: '100%' },
  walletPickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
  },
  walletPickerCard: {
    backgroundColor: Colors.bg.primary,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    maxHeight: '60%',
  },
  walletPickerTitle: { ...Typography.bodyBold, color: Colors.text.primary, marginBottom: 10 },
  walletPickerMessage: {
    backgroundColor: `${Colors.expense}15`,
    borderRadius: BorderRadius.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: Colors.expense,
  },
  walletPickerMessageText: {
    ...Typography.small,
    color: Colors.text.primary,
    flex: 1,
  },
  walletPickerList: { maxHeight: 260 },
  walletPickerItem: {
    height: 56,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  walletPickerItemActive: { backgroundColor: `${Colors.brand.purple}10` },
  walletInfoColumn: { flex: 1 },
  categoryOptionRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  categoryOptionIcon: { width: 18, textAlign: 'center' },
  walletPickerName: { ...Typography.smallBold, color: Colors.text.primary },
  walletPickerNameSelected: { color: Colors.brand.purple },
  walletPickerNameInsufficent: { color: Colors.text.disabled },
  walletPickerBalance: { ...Typography.small, color: Colors.text.secondary, marginTop: 2 },
  walletPickerBalanceSelected: { color: Colors.text.primary },
  walletPickerBalanceInsufficent: { color: Colors.expense },

  // Fixed Bottom Actions
  bottomActions: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    backgroundColor: Colors.bg.primary,
    borderTopWidth: 1,
    borderTopColor: Colors.border.default,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -12 },
        shadowOpacity: 0.04,
        shadowRadius: 12,
      },
      android: {
        elevation: 24,
      },
    }),
  },
  saveButton: {
    borderRadius: BorderRadius.xl,
    height: 56,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '700',
  },
});
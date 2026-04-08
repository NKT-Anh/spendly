import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import dayjs from 'dayjs';
import * as ImagePicker from 'expo-image-picker';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    Image,
    KeyboardAvoidingView,
    Modal,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CustomAlertModal } from '../components/CustomAlertModal';
import { EXPENSE_CATEGORIES, getCategoryById, INCOME_CATEGORIES } from '../constants/categories';
import { BorderRadius, Colors, Spacing, Typography } from '../constants/colors';
import { useTransactions } from '../hooks/useTransactions';
import type { RootStackParamList } from '../navigation/RootNavigator';
import { useWalletStore } from '../store/walletStore';
import { Transaction } from '../types';
import { formatAmountInput, parseAmount } from '../utils/formatters';

type TransactionDetailRoute = RouteProp<RootStackParamList, 'TransactionDetail'>;

export const TransactionDetailScreen: React.FC = () => {
  const navigation = useNavigation();
  const route = useRoute<TransactionDetailRoute>();
  const wallets = useWalletStore((s) => s.wallets);
  const { updateTransaction, deleteTransaction } = useTransactions();

  const [showWalletPicker, setShowWalletPicker] = useState(false);
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [editedAmount, setEditedAmount] = useState('');
  const [editedType, setEditedType] = useState<'expense' | 'income'>('expense');
  const [editedCategoryId, setEditedCategoryId] = useState('food');
  const [editedDate, setEditedDate] = useState('');
  const [editedNote, setEditedNote] = useState('');
  const [editedWalletId, setEditedWalletId] = useState('');
  const [editedWalletName, setEditedWalletName] = useState('');
  const [replacementImageUri, setReplacementImageUri] = useState<string | undefined>();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [notifyAlert, setNotifyAlert] = useState({
    visible: false,
    title: '',
    message: '',
    tone: 'warning' as 'info' | 'warning' | 'error' | 'success',
  });
  const [imagePickerVisible, setImagePickerVisible] = useState(false);

  const transaction: Transaction | undefined = route.params?.transaction;

  useEffect(() => {
    if (!transaction) return;
    setEditedAmount(transaction.amount.toLocaleString('vi-VN'));
    setEditedType(transaction.type);
    setEditedCategoryId(transaction.categoryId);
    setEditedDate(transaction.date);
    setEditedNote(transaction.note || '');
    setEditedWalletId(transaction.walletId);
    setEditedWalletName(transaction.walletName);
    setReplacementImageUri(undefined);
    setShowWalletPicker(false);
  }, [transaction]);

  if (!transaction) {
    return (
      <SafeAreaView style={styles.emptySafe}>
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyTitle}>Không tìm thấy giao dịch</Text>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.backBtnText}>Quay lại</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const selectedDate = dayjs(editedDate).startOf('day');
  const today = dayjs().startOf('day');
  const canGoNextDay = selectedDate.isBefore(today, 'day');
  const dateLabel = selectedDate.isSame(today, 'day') ? 'Hôm nay' : selectedDate.format('DD/MM/YYYY');
  const categoryOptions = transaction.type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
  const selectedCategory = getCategoryById(editedCategoryId);
  const selectedWallet = wallets.find((wallet) => wallet.id === editedWalletId);
  const walletAccentColor = selectedWallet?.color || Colors.brand.purple;

  const goPrevDay = () => {
    setEditedDate(selectedDate.subtract(1, 'day').format('YYYY-MM-DD'));
  };

  const goNextDay = () => {
    if (!canGoNextDay) return;
    setEditedDate(selectedDate.add(1, 'day').format('YYYY-MM-DD'));
  };

  const handleSave = () => {
    const amount = parseAmount(editedAmount);
    if (!amount || amount <= 0) {
      setNotifyAlert({
        visible: true,
        title: 'Lỗi',
        message: 'Vui lòng nhập số tiền hợp lệ',
        tone: 'warning',
      });
      return;
    }

    const dateObj = dayjs(editedDate);
    const updatedTx: Transaction = {
      ...transaction,
      amount,
      type: transaction.type,
      categoryId: editedCategoryId as Transaction['categoryId'],
      categoryName: getCategoryById(editedCategoryId).name,
      note: editedNote.trim(),
      date: editedDate,
      month: dateObj.format('YYYY-MM'),
      year: dateObj.format('YYYY'),
      timestamp: dateObj.valueOf(),
      walletId: editedWalletId,
      walletName: editedWalletName,
    };

    updateTransaction(updatedTx, replacementImageUri);
    navigation.goBack();
  };

  const handleDelete = () => {
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = () => {
    setShowDeleteConfirm(false);
    deleteTransaction(transaction.id);
    navigation.goBack();
  };

  const pickFromLibrary = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        console.log('[Permissions] ❌ Quyền thư viện ảnh bị từ chối');
        setNotifyAlert({
          visible: true,
          title: 'Quyền truy cập',
          message: 'Hãy cấp quyền truy cập thư viện ảnh trong cài đặt để sử dụng tính năng này.',
          tone: 'warning',
        });
        return;
      }

      console.log('[Permissions] ✅ Quyền thư viện ảnh được cấp');
      const result = await ImagePicker.launchImageLibraryAsync({
        quality: 0.65,
        allowsEditing: false,
      });

      if (!result.canceled) {
        console.log('[Image Picker] 🖼️ Ảnh được chọn:', result.assets[0].uri);
        setReplacementImageUri(result.assets[0].uri);
      }
    } catch (error) {
      console.error('[Image Picker] ❌ Lỗi khi chọn ảnh:', error);
      setNotifyAlert({
        visible: true,
        title: 'Lỗi',
        message: 'Không thể mở thư viện ảnh. Vui lòng thử lại.',
        tone: 'error',
      });
    }
  };

  const captureFromCamera = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        console.log('[Permissions] ❌ Quyền camera bị từ chối');
        setNotifyAlert({
          visible: true,
          title: 'Quyền camera',
          message: 'Hãy cấp quyền camera trong cài đặt để chụp ảnh hóa đơn.',
          tone: 'warning',
        });
        return;
      }

      console.log('[Permissions] ✅ Quyền camera được cấp');
      const result = await ImagePicker.launchCameraAsync({
        quality: 0.65,
        allowsEditing: false,
      });

      if (!result.canceled) {
        console.log('[Camera] 📸 Ảnh vừa chụp:', result.assets[0].uri);
        setReplacementImageUri(result.assets[0].uri);
      }
    } catch (error) {
      console.error('[Camera] ❌ Lỗi khi chụp ảnh:', error);
      setNotifyAlert({
        visible: true,
        title: 'Lỗi',
        message: 'Không thể mở camera. Vui lòng thử lại.',
        tone: 'error',
      });
    }
  };

  const handlePickReplacementImage = () => {
    setImagePickerVisible(true);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <View style={styles.content}>
          <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Ionicons name="arrow-back" size={24} color={Colors.text.primary} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Chỉnh sửa giao dịch</Text>
            <View style={{ width: 40 }} />
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
          >
            <View style={styles.overviewCard}>
              <View style={styles.overviewTopRow}>
                <View style={styles.overviewImageWrap}>
                  <View style={styles.overviewImageSquare}>
                    {replacementImageUri || transaction.imageUrl ? (
                      <Image
                        source={{ uri: replacementImageUri || transaction.imageUrl }}
                        style={styles.receiptImage}
                        resizeMode="contain"
                      />
                    ) : (
                      <View style={styles.imagePlaceholder}>
                        <Ionicons name="image-outline" size={18} color={Colors.text.hint} />
                      </View>
                    )}
                  </View>
                  <TouchableOpacity style={styles.cameraCornerBtn} onPress={handlePickReplacementImage}>
                    <Ionicons name="camera" size={13} color="white" />
                  </TouchableOpacity>
                </View>

                <View style={styles.editTopInfoCol}>
                  <View style={styles.typeSwitcherCompact}>
                    <View style={[styles.readOnlyTypeBadge, styles.lockedTypeBadge]}>
                      <Text style={styles.metaValue}>{transaction.type === 'expense' ? 'Chi tiêu' : 'Thu nhập'}</Text>
                      <Ionicons name="lock-closed" size={12} color={Colors.text.secondary} />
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
                  <View style={styles.fieldMeta}>
                    <Ionicons name="create-outline" size={18} color={Colors.text.secondary} />
                    <Text style={styles.fieldLabel}>Ghi chú</Text>
                  </View>
                    <TextInput
                      style={styles.fieldInput}
                      value={editedNote}
                      onChangeText={setEditedNote}
                      placeholder="Ghi chú..."
                      placeholderTextColor={Colors.text.hint}
                    />
                </View>

                <View style={styles.divider} />

                <View style={styles.fieldRow}>
                  <View style={styles.fieldMeta}>
                    <Ionicons name="wallet-outline" size={18} color={walletAccentColor} />
                    <Text style={styles.fieldLabel}>Ví</Text>
                  </View>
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
                      <Text style={[styles.walletSelectText, { color: walletAccentColor }]}>{editedWalletName}</Text>
                      <Ionicons name="chevron-down" size={14} color={Colors.text.secondary} />
                    </TouchableOpacity>
                </View>

                <View style={styles.divider} />

                <View style={styles.fieldRow}>
                  <View style={styles.fieldMeta}>
                    <Ionicons name="calendar-outline" size={18} color={Colors.text.secondary} />
                    <Text style={styles.fieldLabel}>Ngày</Text>
                  </View>
                    <View style={styles.dateControls}>
                      <TouchableOpacity style={styles.dateArrowBtn} onPress={goPrevDay}>
                        <Ionicons name="chevron-back" size={16} color={Colors.text.secondary} />
                      </TouchableOpacity>
                      <Text style={styles.dateValue}>{dateLabel}</Text>
                      <TouchableOpacity
                        style={[styles.dateArrowBtn, !canGoNextDay && styles.dateArrowDisabled]}
                        onPress={goNextDay}
                        disabled={!canGoNextDay}
                      >
                        <Ionicons name="chevron-forward" size={16} color={canGoNextDay ? Colors.text.secondary : Colors.text.disabled} />
                      </TouchableOpacity>
                    </View>
                </View>
              </View>

              <View style={styles.overviewAmountRow}>
                <Text style={styles.metaLabel}>Số tiền</Text>
                  <TextInput
                    style={[styles.amountInput, styles.editAmountInput, { color: transaction.type === 'expense' ? Colors.expense : Colors.income }]}
                    value={editedAmount}
                    onChangeText={(value) => setEditedAmount(formatAmountInput(value))}
                    keyboardType="numeric"
                    placeholder="0"
                    placeholderTextColor={Colors.text.hint}
                  />
              </View>

              <View style={styles.overviewActions}>
                <TouchableOpacity style={[styles.btn, styles.actionBtn, styles.saveBtn]} onPress={handleSave}>
                  <Ionicons name="checkmark" size={20} color="white" />
                </TouchableOpacity>
                <TouchableOpacity style={[styles.btn, styles.actionBtn, styles.deleteBtn]} onPress={handleDelete}>
                  <Ionicons name="trash-outline" size={20} color={Colors.error} />
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>

      <Modal visible={showWalletPicker} transparent animationType="fade" onRequestClose={() => setShowWalletPicker(false)}>
        <TouchableOpacity activeOpacity={1} style={styles.walletPickerOverlay} onPress={() => setShowWalletPicker(false)}>
          <TouchableOpacity activeOpacity={1} style={styles.walletPickerCard} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.walletPickerTitle}>Chọn tài khoản thanh toán</Text>
            <ScrollView style={styles.walletPickerList} showsVerticalScrollIndicator={false}>
              {wallets.map((wallet) => {
                const isSelected = wallet.id === editedWalletId;
                const itemColor = wallet.color || Colors.brand.purple;
                return (
                  <TouchableOpacity
                    key={wallet.id}
                    style={[
                      styles.walletPickerItem,
                      isSelected && styles.walletPickerItemActive,
                      isSelected && { backgroundColor: `${itemColor}15` },
                    ]}
                    onPress={() => {
                      setEditedWalletId(wallet.id);
                      setEditedWalletName(wallet.name);
                      setShowWalletPicker(false);
                    }}
                  >
                    <View style={styles.walletOptionRow}>
                      <View style={[styles.walletOptionDot, { backgroundColor: wallet.color || Colors.brand.purple }]} />
                      <MaterialCommunityIcons
                        name={(wallet.icon || 'wallet') as never}
                        size={15}
                        color={itemColor}
                      />
                      <Text style={[styles.walletPickerName, isSelected && { color: itemColor }]}>{wallet.name}</Text>
                    </View>
                    {isSelected && <Ionicons name="checkmark-circle" size={18} color={itemColor} />}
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
                const isSelected = category.id === editedCategoryId;
                return (
                  <TouchableOpacity
                    key={category.id}
                    style={[styles.walletPickerItem, isSelected && styles.walletPickerItemActive]}
                    onPress={() => {
                      setEditedCategoryId(category.id);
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
        visible={showDeleteConfirm}
        mode="confirm"
        tone="error"
        title="Xóa giao dịch"
        message="Bạn có chắc muốn xóa giao dịch này?"
        confirmText="Xóa"
        cancelText="Hủy"
        onConfirm={handleConfirmDelete}
        onCancel={() => setShowDeleteConfirm(false)}
      />

      <CustomAlertModal
        visible={notifyAlert.visible}
        mode="notify"
        tone={notifyAlert.tone}
        title={notifyAlert.title}
        message={notifyAlert.message}
        confirmText="Đã hiểu"
        onConfirm={() => setNotifyAlert((prev) => ({ ...prev, visible: false }))}
        onCancel={() => setNotifyAlert((prev) => ({ ...prev, visible: false }))}
      />

      <CustomAlertModal
        visible={imagePickerVisible}
        mode="options"
        tone="info"
        title="Chọn ảnh hóa đơn"
        message="Bạn muốn lấy ảnh từ đâu?"
        onCancel={() => setImagePickerVisible(false)}
        options={[
          { text: 'Thư viện', onPress: () => { setImagePickerVisible(false); pickFromLibrary(); } },
          { text: 'Chụp ảnh', onPress: () => { setImagePickerVisible(false); captureFromCamera(); } },
          { text: 'Hủy', style: 'cancel', onPress: () => setImagePickerVisible(false) },
        ]}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg.primary },
  emptySafe: { flex: 1, backgroundColor: Colors.bg.primary },
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  emptyTitle: { ...Typography.bodyBold, color: Colors.text.primary },
  backBtn: { paddingHorizontal: 16, height: 40, borderRadius: BorderRadius.lg, backgroundColor: Colors.bg.secondary, alignItems: 'center', justifyContent: 'center' },
  backBtnText: { ...Typography.smallBold, color: Colors.text.primary },
  content: {
    flex: 1,
    backgroundColor: Colors.bg.primary,
    padding: Spacing.md,
    paddingBottom: Platform.OS === 'ios' ? Spacing.lg : Spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  headerTitle: { ...Typography.bodyBold, color: Colors.text.primary, fontSize: 17 },
  body: { flex: 1 },
  bodyContent: { paddingBottom: Spacing.md },
  overviewCard: {
    direction: 'ltr',
    backgroundColor: Colors.bg.secondary,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border.default,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  overviewTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.md,
    alignItems: 'center',
  },
  overviewInfoCol: {
    flex: 1,
    minHeight: 112,
    justifyContent: 'center',
    gap: 8,
  },
  editTopInfoCol: {
    flex: 1,
    gap: 6,
  },
  typeSwitcherCompact: {
    flexDirection: 'row',
    backgroundColor: Colors.bg.tertiary,
    borderRadius: BorderRadius.full,
    padding: 4,
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  readOnlyTypeBadge: {
    flex: 1,
    height: 34,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.bg.secondary,
    flexDirection: 'row',
    gap: 8,
  },
  lockedTypeBadge: {
    backgroundColor: Colors.bg.primary,
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  overviewAmount: {
    ...Typography.h2,
    fontSize: 28,
    lineHeight: 34,
  },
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
  categoryDropdownLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  categoryDropdownText: {
    ...Typography.smallBold,
    color: Colors.text.primary,
  },
  overviewDate: {
    ...Typography.small,
    color: Colors.text.secondary,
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
  overviewTypeRow: {
    marginTop: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  overviewBottomRow: {
    marginTop: Spacing.sm,
    flexDirection: 'row',
    direction: 'ltr',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  overviewAmountRow: {
    marginTop: Spacing.md,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border.default,
    alignItems: 'flex-start',
    gap: 2,
  },
  detailsCardCompact: {
    backgroundColor: Colors.bg.primary,
    borderWidth: 1,
    borderColor: Colors.border.default,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    marginTop: Spacing.md,
  },
  overviewBottomCol: {
    flex: 1,
    gap: 2,
  },
  overviewBottomColRight: {
    flex: 1,
    gap: 2,
    alignItems: 'flex-end',
  },
  metaLabel: {
    ...Typography.xs,
    color: Colors.text.secondary,
  },
  metaValue: {
    ...Typography.smallBold,
    color: Colors.text.primary,
  },
  overviewActions: {
    marginTop: Spacing.md,
    flexDirection: 'row',
    direction: 'ltr',
    gap: Spacing.sm,
  },
  typeSwitcher: {
    flexDirection: 'row',
    backgroundColor: Colors.bg.secondary,
    borderRadius: BorderRadius.full,
    padding: 4,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  typeBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: BorderRadius.full },
  typeExpense: { backgroundColor: Colors.expense },
  typeIncome: { backgroundColor: Colors.income },
  typeText: { ...Typography.bodyBold, color: Colors.text.secondary },
  activeTypeText: { color: '#fff' },
  amountCard: {
    alignItems: 'center',
    marginBottom: Spacing.md,
    backgroundColor: Colors.bg.secondary,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border.default,
    paddingVertical: Spacing.md,
  },
  amountLabel: { ...Typography.xs, color: Colors.text.secondary, marginBottom: 4 },
  amount: { ...Typography.h2, fontSize: 30 },
  amountInput: {
    ...Typography.h2,
    fontSize: 30,
    minWidth: 180,
    textAlign: 'center',
    fontWeight: '800',
  },
  editAmountInput: {
    minWidth: 0,
    width: '100%',
    textAlign: 'left',
  },
  sectionTitle: { ...Typography.smallBold, color: Colors.text.secondary, marginBottom: 8 },
  categoryViewCard: {
    backgroundColor: Colors.bg.secondary,
    borderWidth: 1,
    borderColor: Colors.border.default,
    borderRadius: BorderRadius.md,
    paddingVertical: 12,
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.md,
  },
  categoryViewText: { ...Typography.bodyBold },
  detailsCard: {
    backgroundColor: Colors.bg.secondary,
    borderWidth: 1,
    borderColor: Colors.border.default,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.md,
  },
  fieldRow: { flexDirection: 'row', alignItems: 'center', minHeight: 52, gap: 10 },
  fieldMeta: { flexDirection: 'row', alignItems: 'center', gap: 8, minWidth: 92 },
  fieldLabel: { ...Typography.small, color: Colors.text.secondary },
  fieldInput: { flex: 1, ...Typography.body, color: Colors.text.primary },
  fieldValue: { ...Typography.bodyBold, color: Colors.text.primary, marginLeft: 'auto' },
  walletSelectBtn: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.bg.tertiary,
    borderWidth: 1,
    borderColor: Colors.border.default,
    borderRadius: BorderRadius.full,
    paddingHorizontal: 10,
    height: 30,
  },
  walletSelectText: { ...Typography.smallBold, color: Colors.text.primary },
  walletOptionRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  walletOptionDot: { width: 8, height: 8, borderRadius: 4 },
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
  dateValue: { ...Typography.bodyBold, color: Colors.text.primary, minWidth: 92, textAlign: 'center' },
  imageSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  imageCard: {
    backgroundColor: Colors.bg.secondary,
    borderWidth: 1,
    borderColor: Colors.border.default,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  imageSquareFrame: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.bg.tertiary,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  receiptImage: {
    width: '100%',
    height: '100%',
  },
  imagePlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  placeholderText: { ...Typography.xs, color: Colors.text.hint },
  changeImageInlineBtn: {
    height: 30,
    paddingHorizontal: 10,
    borderRadius: BorderRadius.full,
    backgroundColor: `${Colors.brand.purple}12`,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  changeImageText: { ...Typography.xs, color: Colors.brand.purple, fontWeight: '700' },
  imageHint: {
    ...Typography.xs,
    color: Colors.text.secondary,
    marginTop: 8,
    textAlign: 'center',
  },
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
  walletPickerList: { maxHeight: 260 },
  walletPickerItem: {
    height: 42,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  walletPickerItemActive: { backgroundColor: `${Colors.brand.purple}10` },
  categoryOptionRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  categoryOptionIcon: { width: 18, textAlign: 'center' },
  walletPickerName: { ...Typography.smallBold, color: Colors.text.primary },
  btn: {
    height: 44,
    borderRadius: BorderRadius.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  actionBtn: { flex: 1 },
  deleteBtn: { backgroundColor: Colors.error + '15' },
  deleteBtnText: { ...Typography.bodyBold, color: Colors.error },
  cancelBtn: { flex: 1, backgroundColor: Colors.bg.secondary },
  cancelBtnText: { ...Typography.bodyBold, color: Colors.text.secondary },
  saveBtn: { backgroundColor: Colors.brand.purple },
  saveBtnText: { ...Typography.bodyBold, color: 'white' },
});

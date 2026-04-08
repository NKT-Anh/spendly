import { Ionicons } from '@expo/vector-icons';
import dayjs from 'dayjs';
import * as ImagePicker from 'expo-image-picker';
import React, { useEffect, useState } from 'react';
import {
    Image,
    KeyboardAvoidingView,
    Modal,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { CategoryPicker } from '../components/CategoryPicker';
import { CustomAlertModal } from '../components/CustomAlertModal';
import { getCategoryById } from '../constants/categories';
import { BorderRadius, Colors, Spacing, Typography } from '../constants/colors';
import { useWalletStore } from '../store/walletStore';
import { Transaction } from '../types';
import { formatAmountInput, formatCurrencyFull, parseAmount } from '../utils/formatters';

interface Props {
    isVisible: boolean;
    transaction: Transaction | null;
    onClose: () => void;
    onDelete: (id: string) => void;
    onSave: (updatedTx: Transaction, newImageUri?: string) => void;
}

export const TransactionDetailModal: React.FC<Props> = ({ isVisible, transaction, onClose, onDelete, onSave }) => {
    const wallets = useWalletStore((s) => s.wallets);
    const [isEditing, setIsEditing] = useState(false);
    const [showWalletPicker, setShowWalletPicker] = useState(false);
    const [editedAmount, setEditedAmount] = useState('');
    const [editedType, setEditedType] = useState<'expense' | 'income'>('expense');
    const [editedCategoryId, setEditedCategoryId] = useState(transaction?.categoryId ?? 'food');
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

    useEffect(() => {
        if (transaction) {
            setEditedAmount(transaction.amount.toLocaleString('vi-VN'));
            setEditedType(transaction.type);
            setEditedCategoryId(transaction.categoryId);
            setEditedDate(transaction.date);
            setEditedNote(transaction.note || '');
            setEditedWalletId(transaction.walletId);
            setEditedWalletName(transaction.walletName);
            setReplacementImageUri(undefined);
            setShowWalletPicker(false);
            setShowDeleteConfirm(false);
        }
    }, [transaction]);

    if (!transaction) return null;

    const selectedDate = dayjs(editedDate).startOf('day');
    const today = dayjs().startOf('day');
    const canGoNextDay = selectedDate.isBefore(today, 'day');
    const dateLabel = selectedDate.isSame(today, 'day') ? 'Hôm nay' : selectedDate.format('DD/MM/YYYY');
    const viewCategory = getCategoryById(transaction.categoryId);
    const selectedWallet = wallets.find((wallet) => wallet.id === editedWalletId);
    const walletAccentColor = selectedWallet?.color || Colors.brand.purple;

    const handleTypeChange = (nextType: 'expense' | 'income') => {
        setEditedType(nextType);
        setEditedCategoryId(nextType === 'expense' ? 'food' : 'salary');
    };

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
            type: editedType,
            categoryId: editedCategoryId,
            categoryName: getCategoryById(editedCategoryId).name,
            note: editedNote.trim(),
            date: editedDate,
            month: dateObj.format('YYYY-MM'),
            year: dateObj.format('YYYY'),
            timestamp: dateObj.valueOf(),
            walletId: editedWalletId,
            walletName: editedWalletName,
        };

        onSave(updatedTx, replacementImageUri);
        setIsEditing(false);
    };

    const handlePickReplacementImage = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            quality: 0.65,
            allowsEditing: true,
        });
        if (!result.canceled) {
            setReplacementImageUri(result.assets[0].uri);
        }
    };

    const handleClose = () => {
        setIsEditing(false);
        setShowWalletPicker(false);
        setReplacementImageUri(undefined);
        setShowDeleteConfirm(false);
        onClose();
    };

    const handleDeletePress = () => {
        setShowDeleteConfirm(true);
    };

    const handleConfirmDelete = () => {
        setShowDeleteConfirm(false);
        onDelete(transaction.id);
    };

    return (
        <Modal
            visible={isVisible}
            animationType="slide"
            transparent
            onRequestClose={handleClose}
        >
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={{ flex: 1 }}
            >
                <TouchableOpacity
                    activeOpacity={1}
                    style={styles.overlay}
                    onPress={handleClose}
                >
                    <TouchableOpacity
                        activeOpacity={1}
                        style={styles.content}
                        onPress={(e) => e.stopPropagation()}
                    >
                        <View style={styles.header}>
                            <TouchableOpacity onPress={handleClose}>
                                <Ionicons name="close" size={24} color={Colors.text.primary} />
                            </TouchableOpacity>
                            <Text style={styles.headerTitle}>{isEditing ? 'Chỉnh sửa' : 'Chi tiết'}</Text>
                            {!isEditing ? (
                                <TouchableOpacity onPress={() => setIsEditing(true)}>
                                    <Text style={styles.editBtn}>Sửa</Text>
                                </TouchableOpacity>
                            ) : (
                                <View style={{ width: 40 }} />
                            )}
                        </View>

                        <ScrollView showsVerticalScrollIndicator={false} style={styles.body}>
                            <View style={styles.typeSwitcher}>
                                <TouchableOpacity
                                    style={[styles.typeBtn, editedType === 'expense' && styles.typeExpense]}
                                    onPress={() => isEditing && handleTypeChange('expense')}
                                    disabled={!isEditing}
                                >
                                    <Text style={[styles.typeText, editedType === 'expense' && styles.activeTypeText]}>Chi tiêu</Text>
                                </TouchableOpacity>
                                <TouchableOpacity
                                    style={[styles.typeBtn, editedType === 'income' && styles.typeIncome]}
                                    onPress={() => isEditing && handleTypeChange('income')}
                                    disabled={!isEditing}
                                >
                                    <Text style={[styles.typeText, editedType === 'income' && styles.activeTypeText]}>Thu nhập</Text>
                                </TouchableOpacity>
                            </View>

                            <View style={styles.amountSection}>
                                {isEditing ? (
                                    <TextInput
                                        style={[styles.amountInput, { color: editedType === 'expense' ? Colors.expense : Colors.income }]}
                                        value={editedAmount}
                                        onChangeText={(value) => setEditedAmount(formatAmountInput(value))}
                                        keyboardType="numeric"
                                        placeholder="0"
                                        placeholderTextColor={Colors.text.hint}
                                    />
                                ) : (
                                    <Text style={[styles.amount, { color: transaction.type === 'expense' ? Colors.expense : Colors.income }]}>
                                        {transaction.type === 'expense' ? '-' : '+'}{formatCurrencyFull(transaction.amount)}
                                    </Text>
                                )}
                            </View>

                            <Text style={styles.sectionTitle}>Danh mục</Text>
                            {isEditing ? (
                                <CategoryPicker
                                    type={editedType}
                                    selected={editedCategoryId}
                                    onSelect={setEditedCategoryId}
                                />
                            ) : (
                                <View style={styles.categoryViewCard}>
                                    <Text style={[styles.categoryViewText, { color: viewCategory.color }]}>{transaction.categoryName}</Text>
                                </View>
                            )}

                            <View style={styles.detailsCard}>
                                <View style={styles.fieldRow}>
                                    <Ionicons name="create-outline" size={18} color={Colors.text.secondary} />
                                    {isEditing ? (
                                        <TextInput
                                            style={styles.fieldInput}
                                            value={editedNote}
                                            onChangeText={setEditedNote}
                                            placeholder="Ghi chú..."
                                            placeholderTextColor={Colors.text.hint}
                                        />
                                    ) : (
                                        <Text style={styles.fieldValue}>{transaction.note || 'Không có ghi chú'}</Text>
                                    )}
                                </View>

                                <View style={styles.divider} />

                                <View style={styles.fieldRow}>
                                    <Ionicons name="calendar-outline" size={18} color={Colors.text.secondary} />
                                    {isEditing ? (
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
                                                <Ionicons
                                                    name="chevron-forward"
                                                    size={16}
                                                    color={canGoNextDay ? Colors.text.secondary : Colors.text.disabled}
                                                />
                                            </TouchableOpacity>
                                        </View>
                                    ) : (
                                        <Text style={styles.fieldValue}>{dateLabel}</Text>
                                    )}
                                </View>

                                <View style={styles.divider} />

                                <View style={styles.fieldRow}>
                                    <Ionicons name="wallet-outline" size={18} color={walletAccentColor} />
                                    {isEditing ? (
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
                                            <Text style={[styles.walletSelectText, { color: walletAccentColor }]}>{editedWalletName}</Text>
                                            <Ionicons name="chevron-down" size={14} color={Colors.text.secondary} />
                                        </TouchableOpacity>
                                    ) : (
                                        <Text style={styles.fieldValue}>{transaction.walletName}</Text>
                                    )}
                                </View>
                            </View>

                            <Text style={styles.sectionTitle}>Ảnh hóa đơn</Text>
                            <View style={styles.imageCard}>
                                {replacementImageUri || transaction.imageUrl ? (
                                    <Image
                                        source={{ uri: replacementImageUri || transaction.imageUrl }}
                                        style={styles.receiptImage}
                                    />
                                ) : (
                                    <View style={styles.imagePlaceholder}>
                                        <Ionicons name="image-outline" size={16} color={Colors.text.hint} />
                                        <Text style={styles.placeholderText}>Chưa có ảnh đính kèm</Text>
                                    </View>
                                )}

                                {isEditing && (
                                    <TouchableOpacity style={styles.changeImageBtn} onPress={handlePickReplacementImage}>
                                        <Ionicons name="camera-outline" size={14} color={Colors.brand.purple} />
                                        <Text style={styles.changeImageText}>
                                            {replacementImageUri ? 'Đổi lại ảnh' : 'Đổi ảnh'}
                                        </Text>
                                    </TouchableOpacity>
                                )}
                            </View>
                        </ScrollView>

                        <View style={styles.footer}>
                            {isEditing ? (
                                <View style={styles.editActions}>
                                    <TouchableOpacity
                                        style={[styles.btn, styles.cancelBtn]}
                                        onPress={() => setIsEditing(false)}
                                    >
                                        <Text style={styles.cancelBtnText}>Hủy</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                        style={[styles.btn, styles.saveBtn]}
                                        onPress={handleSave}
                                    >
                                        <Text style={styles.saveBtnText}>Lưu</Text>
                                    </TouchableOpacity>
                                </View>
                            ) : (
                                <TouchableOpacity
                                    style={[styles.btn, styles.deleteBtn]}
                                    onPress={handleDeletePress}
                                >
                                    <Ionicons name="trash-outline" size={20} color={Colors.error} />
                                    <Text style={styles.deleteBtnText}>Xóa giao dịch</Text>
                                </TouchableOpacity>
                            )}
                        </View>
                    </TouchableOpacity>
                </TouchableOpacity>
            </KeyboardAvoidingView>

            <Modal
                visible={showWalletPicker}
                transparent
                animationType="fade"
                onRequestClose={() => setShowWalletPicker(false)}
            >
                <TouchableOpacity
                    activeOpacity={1}
                    style={styles.walletPickerOverlay}
                    onPress={() => setShowWalletPicker(false)}
                >
                    <TouchableOpacity
                        activeOpacity={1}
                        style={styles.walletPickerCard}
                        onPress={(e) => e.stopPropagation()}
                    >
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
                                        <Text style={[styles.walletPickerName, isSelected && { color: itemColor }]}>{wallet.name}</Text>
                                        {isSelected && <Ionicons name="checkmark-circle" size={18} color={itemColor} />}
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
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end'
    },
    content: {
        backgroundColor: Colors.bg.primary,
        borderTopLeftRadius: BorderRadius.xl,
        borderTopRightRadius: BorderRadius.xl,
        minHeight: '72%',
        maxHeight: '97%',
        padding: Spacing.md,
        paddingBottom: Platform.OS === 'ios' ? Spacing.lg : Spacing.md
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: Spacing.md
    },
    headerTitle: { ...Typography.bodyBold, color: Colors.text.primary, fontSize: 17 },
    editBtn: { ...Typography.smallBold, color: Colors.brand.purple },
    body: { flex: 1 },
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
    amountSection: { alignItems: 'center', marginBottom: Spacing.md },
    amount: { ...Typography.h2, fontSize: 30 },
    amountInput: {
        ...Typography.h2,
        fontSize: 30,
        minWidth: 180,
        textAlign: 'center',
        fontWeight: '800',
    },
    sectionTitle: { ...Typography.smallBold, color: Colors.text.secondary, marginBottom: 6 },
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
        marginBottom: Spacing.sm,
    },
    fieldRow: { flexDirection: 'row', alignItems: 'center', minHeight: 46, gap: 8 },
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
    imageCard: {
        backgroundColor: Colors.bg.secondary,
        borderWidth: 1,
        borderColor: Colors.border.default,
        borderRadius: BorderRadius.md,
        padding: Spacing.sm,
        marginBottom: Spacing.sm,
    },
    receiptImage: {
        width: '100%',
        height: 120,
        borderRadius: BorderRadius.sm,
        marginBottom: 8,
    },
    imagePlaceholder: {
        height: 72,
        borderRadius: BorderRadius.sm,
        backgroundColor: Colors.bg.tertiary,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        marginBottom: 8,
    },
    placeholderText: { ...Typography.xs, color: Colors.text.hint },
    changeImageBtn: {
        height: 32,
        borderRadius: BorderRadius.full,
        backgroundColor: `${Colors.brand.purple}12`,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
    },
    changeImageText: { ...Typography.xs, color: Colors.brand.purple, fontWeight: '700' },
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
    walletPickerName: { ...Typography.smallBold, color: Colors.text.primary },
    footer: { paddingTop: 4, paddingBottom: 2 },
    btn: {
        height: 44,
        borderRadius: BorderRadius.lg,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8
    },
    deleteBtn: { backgroundColor: Colors.error + '15' },
    deleteBtnText: { ...Typography.bodyBold, color: Colors.error },
    editActions: { flexDirection: 'row', gap: Spacing.md },
    cancelBtn: { flex: 1, backgroundColor: Colors.bg.secondary },
    cancelBtnText: { ...Typography.bodyBold, color: Colors.text.secondary },
    saveBtn: { flex: 2, backgroundColor: Colors.brand.purple },
    saveBtnText: { ...Typography.bodyBold, color: 'white' },
});
// ============================================================
// SPENDLY - TransactionItem v2 (Optimized for Light Theme)
// ============================================================
import { MaterialCommunityIcons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
    Image,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { getCategoryById } from '../constants/categories';
import { BorderRadius, Colors, Spacing, Typography } from '../constants/colors';
import { useWalletStore } from '../store/walletStore';
import { Transaction } from '../types';
import { formatCurrencyFull } from '../utils/formatters';
import { CategoryIcon } from './CategoryIcon';
import { CustomAlertModal } from './CustomAlertModal';

interface TransactionItemProps {
    transaction: Transaction;
    onPress?: () => void;
    onDelete?: (id: string) => void;
}

export const TransactionItem: React.FC<TransactionItemProps> = ({
    transaction,
    onPress,
    onDelete,
}) => {
    const category = getCategoryById(transaction.categoryId);
    const isExpense = transaction.type === 'expense';
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const wallet = useWalletStore(
        (s) => s.wallets.find((item) => item.id === transaction.walletId)
    );
    const walletColor = wallet?.color || Colors.brand.purple;
    const walletIcon = (wallet?.icon || 'wallet-outline') as React.ComponentProps<typeof MaterialCommunityIcons>['name'];

    const handleLongPress = () => {
        if (!onDelete) return;
        setShowDeleteConfirm(true);
    };

    return (
        <>
            <TouchableOpacity
                style={styles.container}
                onPress={onPress}
                onLongPress={handleLongPress}
                activeOpacity={0.6}
            >
                {/* Ưu tiên ảnh hóa đơn; nếu không có thì fallback về icon danh mục */}
                <View style={[styles.iconBox, { backgroundColor: `${category.color}15` }]}> 
                    {transaction.imageUrl ? (
                        <Image
                            source={{ uri: transaction.imageUrl }}
                            style={styles.receiptThumb}
                            resizeMode="cover"
                        />
                    ) : (
                        <CategoryIcon name={category.icon} size={22} color={category.color} />
                    )}
                </View>

                {/* Content Info */}
                <View style={styles.info}>
                    <View style={styles.titleRow}>
                        <Text style={styles.categoryName} numberOfLines={1}>
                            {transaction.categoryName}
                        </Text>
                        {/* Amount nằm trong titleRow để canh chỉnh tốt hơn khi có note dài */}
                        <Text style={[styles.amount, { color: isExpense ? Colors.expense : Colors.income }]}> 
                            {isExpense ? '−' : '+'}
                            {formatCurrencyFull(transaction.amount)}
                        </Text>
                    </View>

                    {!!transaction.note && (
                        <Text style={styles.note} numberOfLines={1}>
                            {transaction.note}
                        </Text>
                    )}

                    {/* Meta Row (Ví & Hóa đơn) */}
                    <View style={styles.metaRow}>
                        <View
                            style={[
                                styles.walletBadge,
                                { backgroundColor: `${walletColor}12`, borderColor: `${walletColor}30` },
                            ]}
                        >
                            <MaterialCommunityIcons
                                name={walletIcon}
                                size={10}
                                color={walletColor}
                            />
                            <Text style={[styles.walletLabel, { color: walletColor }]}>{transaction.walletName}</Text>
                        </View>
                        
                        {transaction.imageUrl && (
                            <View style={styles.receiptBadge}>
                                <MaterialCommunityIcons
                                    name="paperclip"
                                    size={10}
                                    color={Colors.brand.blue}
                                />
                                <Text style={styles.hasImage}>Hóa đơn</Text>
                            </View>
                        )}
                    </View>
                </View>
            </TouchableOpacity>

            <CustomAlertModal
                visible={showDeleteConfirm}
                mode="confirm"
                tone="error"
                title="Xóa giao dịch"
                message={`Bạn muốn xóa khoản ${isExpense ? 'chi tiêu' : 'thu nhập'} này?`}
                confirmText="Xóa ngay"
                cancelText="Hủy"
                onConfirm={() => {
                    setShowDeleteConfirm(false);
                    onDelete?.(transaction.id);
                }}
                onCancel={() => setShowDeleteConfirm(false)}
            />
        </>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: Spacing.md,
        paddingHorizontal: Spacing.md,
        backgroundColor: Colors.bg.primary,
    },
    iconBox: {
        width: 48,
        height: 48,
        borderRadius: BorderRadius.md + 2,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        marginRight: Spacing.md,
    },
    receiptThumb: {
        width: '100%',
        height: '100%',
    },
    info: { 
        flex: 1, 
        justifyContent: 'center' 
    },
    titleRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 2,
    },
    categoryName: {
        ...Typography.bodyBold,
        color: Colors.text.primary,
        flex: 1,
        marginRight: Spacing.sm,
    },
    amount: {
        ...Typography.bodyBold,
        fontSize: 16,
    },
    note: {
        ...Typography.small,
        color: Colors.text.secondary,
        marginBottom: 6,
    },
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    walletBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: Colors.bg.secondary,
        borderWidth: 1,
        borderColor: Colors.border.default,
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
        gap: 3,
    },
    walletLabel: {
        ...Typography.xs,
        color: Colors.text.secondary,
        fontWeight: '500',
    },
    receiptBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: `${Colors.brand.blue}10`,
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
        gap: 3,
    },
    hasImage: {
        ...Typography.xs,
        color: Colors.brand.blue,
        fontWeight: '600',
    },
});
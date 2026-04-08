// ============================================================
// SPENDLY - TransactionCard (Premium Floating Style)
// ============================================================
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import { BorderRadius, Colors, Spacing, Typography } from '../constants/colors';
import { formatCurrencyFull } from '../utils/formatters';

interface TransactionCardProps {
    title: string;
    category: string; // Tên danh mục hoặc người liên quan (vd: "Mẹ", "Công ty")
    time: string;
    amount: number;
    type: 'income' | 'expense';
    iconName: any; // Tên icon từ thư viện Ionicons
}

export const TransactionCard: React.FC<TransactionCardProps> = ({
    title,
    category,
    time,
    amount,
    type,
    iconName,
}) => {
    const isExpense = type === 'expense';
    const statusColor = isExpense ? Colors.expense : Colors.income;

    return (
        <View style={styles.cardContainer}>
            {/* Vạch màu chỉ báo cạnh trái (Indicator Bar) - Chiếm 60% chiều cao */}
            <View style={[styles.indicator, { backgroundColor: statusColor }]} />

            <View style={styles.content}>
                {/* Khối Icon với nền mờ 15% theo hệ thống màu mới */}
                <View style={[styles.iconBg, { backgroundColor: statusColor + '15' }]}>
                    <Ionicons name={iconName} size={22} color={statusColor} />
                </View>

                {/* Thông tin giao dịch */}
                <View style={styles.info}>
                    <Text numberOfLines={1} style={styles.titleText}>
                        {title}
                    </Text>
                    <Text style={styles.subtitleText}>
                        {category} • {time}
                    </Text>
                </View>

                {/* Số tiền hiển thị bên phải */}
                <View style={styles.amountWrap}>
                    <Text style={[styles.amountText, { color: statusColor }]}>
                        {isExpense ? '-' : '+'}{formatCurrencyFull(amount)}
                    </Text>
                </View>
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    cardContainer: {
        backgroundColor: Colors.bg.secondary, // Sử dụng màu nền xám nhẹ #F1F5F9
        borderRadius: BorderRadius.xl, // Bo góc lớn 24px
        flexDirection: 'row',
        overflow: 'hidden',
        height: 76,
        borderWidth: 1,
        borderColor: Colors.border.card,
        // Hiệu ứng đổ bóng nhẹ để tách biệt với nền chính
        ...Platform.select({
            ios: {
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.04,
                shadowRadius: 6,
            },
            android: { elevation: 2 },
        }),
    },
    indicator: {
        width: 4,
        height: '50%', // Vạch màu ngắn tạo cảm giác thanh thoát
        alignSelf: 'center',
        borderTopRightRadius: 4,
        borderBottomRightRadius: 4,
    },
    content: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: Spacing.md,
    },
    iconBg: {
        width: 44,
        height: 44,
        borderRadius: BorderRadius.md,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: Spacing.md,
    },
    info: {
        flex: 1,
        justifyContent: 'center',
    },
    titleText: {
        ...Typography.bodyBold,
        color: Colors.text.primary, // Màu chữ #0F172A
        marginBottom: 2,
    },
    subtitleText: {
        ...Typography.small,
        color: Colors.text.secondary, // Màu chữ phụ #556987
    },
    amountWrap: {
        alignItems: 'flex-end',
    },
    amountText: {
        ...Typography.h3,
        fontSize: 16,
        fontWeight: '800',
    },
});
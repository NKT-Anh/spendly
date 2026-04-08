// ============================================================
// SPENDLY - TransactionItem Component
// Single row for a FamilyTransaction — long-press for Edit/Delete
// Visual distinction: "Bạn" (purple left border) vs other members
// ============================================================
import { MaterialCommunityIcons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { FAMILY_CATEGORIES } from '../../../services/familyService';
import { BorderRadius, Colors } from '../../../constants/colors';
import { formatCurrencyFull, formatDateTimeFriendly } from '../../../utils/formatters';
import { CustomAlertModal } from '../../../components/CustomAlertModal';
import type { FamilyTransaction } from '../../../types';

interface Props {
  transaction: FamilyTransaction;
  isCurrentUser: boolean;
  isOwner: boolean;
  onEdit?: (tx: FamilyTransaction) => void;
  onDelete?: (tx: FamilyTransaction) => void;
}

const getCatMeta = (label: string) =>
  FAMILY_CATEGORIES.find((c) => c.label === label) ??
  { icon: 'dots-horizontal', color: '#94A3B8', label };

export const TransactionItem: React.FC<Props> = ({
  transaction: tx,
  isCurrentUser,
  isOwner,
  onEdit,
  onDelete,
}) => {
  const isIncome = tx.type === 'income';
  const cat = getCatMeta(tx.category);
  const amountColor = isIncome ? Colors.income : Colors.expense;
  const sign = isIncome ? '+' : '−';

  const canEdit = isCurrentUser;
  const canDelete = isCurrentUser || isOwner;
  const hasActions = canEdit || canDelete;

  const [showActions, setShowActions] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const handleLongPress = () => {
    if (!hasActions) return;
    setShowActions(true);
  };

  const actionOptions = [
    ...(canEdit
      ? [{
          text: '✏️  Sửa giao dịch',
          style: 'default' as const,
          onPress: () => onEdit?.(tx),
        }]
      : []),
    ...(canDelete
      ? [{
          text: '🗑️  Xóa giao dịch',
          style: 'default' as const,
          onPress: () => {
            setShowActions(false);
            setTimeout(() => setShowDeleteConfirm(true), 300);
          },
        }]
      : []),
    {
      text: 'Đóng',
      style: 'cancel' as const,
      onPress: () => {},
    },
  ];

  // Avatar initial
  const initial = tx.userName.charAt(0).toUpperCase();

  return (
    <>
      <TouchableOpacity
        style={[
          s.row,
          isCurrentUser ? s.rowSelf : s.rowOther,
        ]}
        onLongPress={handleLongPress}
        delayLongPress={400}
        activeOpacity={hasActions ? 0.7 : 1}
      >
        {/* Left accent bar */}
        <View style={[s.accentBar, { backgroundColor: isCurrentUser ? Colors.brand.purple : '#CBD5E1' }]} />

        {/* Avatar */}
        <View style={[s.avatar, { backgroundColor: isCurrentUser ? Colors.brand.purple : '#94A3B8' }]}>
          {isCurrentUser ? (
            <MaterialCommunityIcons name="account" size={16} color="#FFF" />
          ) : (
            <Text style={s.avatarText}>{initial}</Text>
          )}
        </View>

        {/* Category icon */}
        <View style={[s.iconBox, { backgroundColor: `${cat.color}18` }]}>
          <MaterialCommunityIcons name={cat.icon as any} size={18} color={cat.color} />
        </View>

        {/* Middle */}
        <View style={s.middle}>
          <View style={s.topRow}>
            <Text style={s.category} numberOfLines={1}>{tx.category}</Text>
            {/* Who badge */}
            <View style={[s.whoBadge, isCurrentUser ? s.whoBadgeSelf : s.whoBadgeOther]}>
              <Text style={[s.whoBadgeText, isCurrentUser && s.whoBadgeTextSelf]}>
                {isCurrentUser ? 'Bạn' : tx.userName}
              </Text>
            </View>
          </View>
          {!!tx.note && (
            <Text style={s.note} numberOfLines={1}>
              {tx.note}
            </Text>
          )}
          <Text style={s.date}>{formatDateTimeFriendly(tx.createdAt)}</Text>
        </View>

        {/* Amount */}
        <View style={s.amountCol}>
          <Text style={[s.amount, { color: amountColor }]}>
            {sign}{formatCurrencyFull(tx.amount)}
          </Text>
          <Text style={s.typeBadge}>
            {isIncome ? 'Đóng góp' : 'Chi tiêu'}
          </Text>
        </View>
      </TouchableOpacity>

      {/* Action sheet */}
      <CustomAlertModal
        visible={showActions}
        mode="options"
        title={tx.category}
        message={`${sign}${formatCurrencyFull(tx.amount)} · ${isCurrentUser ? 'Bạn' : tx.userName}`}
        tone="info"
        options={actionOptions}
        onCancel={() => setShowActions(false)}
      />

      {/* Delete confirm */}
      <CustomAlertModal
        visible={showDeleteConfirm}
        mode="confirm"
        title="Xóa giao dịch"
        message={`Bạn có chắc muốn xóa "${tx.category}" − ${formatCurrencyFull(tx.amount)}?\n\nHành động này không thể hoàn tác.`}
        tone="error"
        confirmText="Xóa"
        cancelText="Hủy"
        onConfirm={() => {
          setShowDeleteConfirm(false);
          onDelete?.(tx);
        }}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </>
  );
};

const s = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    paddingLeft: 0,
    marginBottom: 6,
    borderRadius: BorderRadius.lg,
    gap: 8,
    overflow: 'hidden',
  },
  rowSelf: {
    backgroundColor: `${Colors.brand.purple}08`,
    borderWidth: 1,
    borderColor: `${Colors.brand.purple}18`,
  },
  rowOther: {
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  accentBar: {
    width: 4,
    alignSelf: 'stretch',
    borderTopLeftRadius: BorderRadius.lg,
    borderBottomLeftRadius: BorderRadius.lg,
  },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  avatarText: { color: '#FFF', fontSize: 12, fontWeight: '800' },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  middle: { flex: 1 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  category: { fontSize: 13, fontWeight: '600', color: Colors.text.primary, flexShrink: 1 },
  whoBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  whoBadgeSelf: {
    backgroundColor: `${Colors.brand.purple}18`,
  },
  whoBadgeOther: {
    backgroundColor: '#F1F5F9',
  },
  whoBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
  },
  whoBadgeTextSelf: {
    color: Colors.brand.purple,
  },
  note: { fontSize: 11, color: Colors.text.secondary, marginBottom: 2 },
  date: { fontSize: 10, color: Colors.text.hint },
  amountCol: { alignItems: 'flex-end', flexShrink: 0 },
  amount: { fontSize: 14, fontWeight: '800' },
  typeBadge: {
    fontSize: 9,
    fontWeight: '600',
    color: Colors.text.hint,
    marginTop: 2,
  },
});

// ============================================================
// SPENDLY - MemberCard Component
// Shows member info + owner-conditional actions
// ============================================================
import { MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BorderRadius, Colors, Spacing } from '../../../constants/colors';
import type { FamilyMember } from '../../../types';

interface Props {
  member: FamilyMember;
  isOwner: boolean;           // Is the CURRENT USER the owner?
  isCurrentUser: boolean;
  onApprove?: (memberId: string) => void;
  onReject?: (memberId: string) => void;
  onRemove?: (memberId: string, userName: string) => void;
}

const ROLE_COLORS: Record<string, string> = {
  owner: '#6D28D9', // Deep Purple
  member: '#3B82F6', // Blue
};

const ROLE_LABELS: Record<string, string> = {
  owner: 'Chủ nhóm',
  member: 'Thành viên',
};

export const MemberCard: React.FC<Props> = ({
  member,
  isOwner,
  isCurrentUser,
  onApprove,
  onReject,
  onRemove,
}) => {
  const isPending = member.status === 'pending';
  const isThisOwner = member.role === 'owner';
  const initial = member.userName.charAt(0).toUpperCase();
  const roleColor = ROLE_COLORS[member.role] ?? Colors.text.secondary;

  const handleRemove = () => {
    onRemove?.(member.id, member.userName);
  };

  return (
    <View style={[s.card, isPending && s.cardPending]}>
      {/* Avatar */}
      <View style={[s.avatar, { backgroundColor: isPending ? Colors.bg.tertiary : roleColor }]}>
        <Text style={s.avatarText}>{initial}</Text>
        {isThisOwner && !isPending && (
          <View style={s.crownBadge}>
            <MaterialCommunityIcons name="crown" size={8} color="#FFF" />
          </View>
        )}
      </View>

      {/* Info */}
      <View style={s.info}>
        <View style={s.nameRow}>
          <Text style={s.name} numberOfLines={1}>{member.userName}</Text>
          {isCurrentUser && <Text style={s.youBadge}>Bạn</Text>}
        </View>
        <View style={s.metaRow}>
          <View style={[s.rolePill, { backgroundColor: `${roleColor}12` }]}>
            <Text style={[s.roleText, { color: roleColor }]}>
              {member.role === 'owner' ? '👑 ' : ''}{ROLE_LABELS[member.role] || 'Thành viên'}
            </Text>
          </View>
          {isPending && (
            <View style={s.pendingPill}>
              <MaterialCommunityIcons name="clock-outline" size={10} color="#D97706" />
              <Text style={s.pendingText}>Chờ duyệt</Text>
            </View>
          )}
        </View>
      </View>

      {/* Actions */}
      <View style={s.actions}>
        {/* Owner approving a pending member */}
        {isOwner && isPending && !isCurrentUser && (
          <>
            <TouchableOpacity
              style={s.approveBtn}
              onPress={() => onApprove?.(member.id)}
              hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
            >
              <MaterialCommunityIcons name="check" size={16} color="#FFF" />
            </TouchableOpacity>
            <TouchableOpacity
              style={s.rejectBtn}
              onPress={() => onReject?.(member.id)}
              hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
            >
              <MaterialCommunityIcons name="close" size={16} color="#FFF" />
            </TouchableOpacity>
          </>
        )}

        {/* Owner removing an active member (not themselves) */}
        {isOwner && !isPending && !isThisOwner && !isCurrentUser && (
          <TouchableOpacity onPress={handleRemove} hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}>
            <MaterialCommunityIcons name="minus-circle-outline" size={22} color={Colors.error} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const s = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: BorderRadius.lg,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  cardPending: {
    opacity: 0.75,
    borderStyle: 'dashed',
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.sm,
    position: 'relative',
  },
  avatarText: { color: '#FFF', fontSize: 18, fontWeight: '800' },
  crownBadge: {
    position: 'absolute',
    bottom: -3,
    right: -3,
    backgroundColor: '#F59E0B',
    borderRadius: 6,
    width: 14,
    height: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#FFF',
  },
  info: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  name: { fontSize: 14, fontWeight: '600', color: Colors.text.primary, flex: 1 },
  youBadge: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.brand.purple,
    backgroundColor: `${Colors.brand.purple}18`,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rolePill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  roleText: { fontSize: 11, fontWeight: '700' },
  pendingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  pendingText: { fontSize: 10, fontWeight: '700', color: '#D97706' },
  actions: { flexDirection: 'row', gap: 6, marginLeft: 8 },
  approveBtn: {
    backgroundColor: '#10B981',
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rejectBtn: {
    backgroundColor: '#EF4444',
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

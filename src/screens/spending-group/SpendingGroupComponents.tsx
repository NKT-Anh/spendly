// ============================================================
// SPENDLY - SpendingGroup Sub-Components (Senior Modular)
// ============================================================
import { MaterialCommunityIcons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { BorderRadius, Colors, Spacing, Typography } from '../../constants/colors';
import { useAuthStore } from '../../store/authStore';
import { useSpendingGroupStore } from '../../store/spendingGroupStore';
import { formatCurrencyFull, formatDateTimeFriendly } from '../../utils/formatters';

// --- 1. OVERVIEW TAB (Activity Feed) ---
export const SpendingGroupOverview = () => {
  const { getStats, activityLogs } = useSpendingGroupStore();
  const stats = getStats();

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 80 }}>
      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Số dư quỹ nhóm</Text>
        <Text style={styles.balanceValue}>{formatCurrencyFull(stats.balance)}</Text>
        <View style={styles.rowLine}>
          <View style={styles.statItem}>
            <Text style={styles.statLabel}>Tổng thu</Text>
            <Text style={[styles.statValue, { color: '#4ADE80' }]}>+{formatCurrencyFull(stats.totalIncome)}</Text>
          </View>
          <View style={[styles.statItem, { borderLeftWidth: 1, borderLeftColor: 'rgba(255,255,255,0.2)', paddingLeft: 15 }]}>
            <Text style={styles.statLabel}>Tổng chi</Text>
            <Text style={[styles.statValue, { color: '#F87171' }]}>-{formatCurrencyFull(stats.totalExpense)}</Text>
          </View>
        </View>
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.cardTitle}>Nhật ký hoạt động</Text>
        <MaterialCommunityIcons name="history" size={20} color={Colors.text.hint} />
      </View>

      {activityLogs.length === 0 ? (
        <View style={styles.emptyCard}>
          <MaterialCommunityIcons name="text-box-search-outline" size={40} color={Colors.border.default} />
          <Text style={styles.emptyText}>Chưa có dữ liệu hoạt động.</Text>
        </View>
      ) : (
        activityLogs.map(log => (
          <View key={log.id} style={styles.logItem}>
            <View style={styles.logDot} />
            <View style={{ flex: 1 }}>
              <Text style={styles.logContent}>
                <Text style={{ fontWeight: '700' }}>{log.userName}</Text> {log.content}
              </Text>
              <Text style={styles.logTime}>{formatDateTimeFriendly(log.timestamp)}</Text>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
};

// --- 2. MEMBERS TAB ---
export const SpendingGroupMembers = ({ isAdmin }: { isAdmin: boolean }) => {
  const { getActiveSpendingGroup, inviteMember, removeMember, respondToInvite, setMemberQuota, memberQuotas, adminApproveJoinRequest } = useSpendingGroupStore();
  const { user } = useAuthStore();
  const spendingGroup = getActiveSpendingGroup();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleInvite = async () => {
    if (!email.trim() || !spendingGroup?.id) return;
    setLoading(true);
    try {
      await inviteMember(spendingGroup.id, email.trim());
      setEmail('');
    } catch (e: any) {
      Alert.alert("Lỗi", e.message || "Không thể mời thành viên");
    } finally {
      setLoading(false);
    }
  };

  const handleSetQuota = (userId: string, name: string) => {
    Alert.prompt(
      "Thiết lập hạn mức",
      `Nhập hạn mức chi tiêu hàng tháng cho ${name} (VNĐ):`,
      [
        { text: "Hủy", style: "cancel" },
        {
          text: "Lưu",
          onPress: (val?: string) => {
            const amount = parseInt(val || '0');
            if (amount > 0) setMemberQuota(userId, name, amount);
          }
        }
      ],
      "plain-text",
      memberQuotas.find(q => q.userId === userId)?.limitAmount.toString() || "1000000"
    );
  };

  if (!spendingGroup) return null;

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 80 }}>
      {isAdmin && (
        <View style={styles.inviteBox}>
          <Text style={styles.cardLabel}>Mời thành viên qua Email</Text>
          <View style={styles.inputRow}>
            <TextInput
              style={styles.flexInput}
              placeholder="example@gmail.com"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
            />
            <TouchableOpacity style={styles.addBtn} onPress={handleInvite} disabled={loading}>
              <Text style={styles.addBtnText}>{loading ? '...' : 'Mời'}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <Text style={styles.cardTitle}>Thành viên ({spendingGroup.members.length})</Text>
      {spendingGroup.members.map((m) => {
        const isSelf = m.userId === user?.id;
        const isPending = m.status === 'pending';
        const quota = memberQuotas.find(q => q.userId === m.userId);

        return (
          <View key={m.userId} style={[styles.memberItem, isPending && { opacity: 0.7, borderStyle: 'dashed' }]}>
            <View style={[styles.avatarMini, isPending && { backgroundColor: Colors.text.hint }]}><Text style={styles.avatarText}>{m.name?.charAt(0).toUpperCase()}</Text></View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={styles.memberName}>{m.name} {m.userId === spendingGroup.adminId && '👑'}</Text>
                {isPending && <View style={styles.pendingBadge}><Text style={styles.pendingText}>Chờ duyệt</Text></View>}
              </View>
              <Text style={styles.memberSub}>
                {m.role === 'admin' ? 'Quản trị viên' : 'Thành viên'}
                {quota && ` • Hạn mức: ${formatCurrencyFull(quota.limitAmount)}`}
              </Text>
            </View>

            <View style={styles.actionRow}>
              {/* Người dùng TỰ chấp nhận/từ chối lời mời từ Admin */}
              {isSelf && isPending && (
                <View style={{ flexDirection: 'row', gap: 8, marginRight: 8 }}>
                  <TouchableOpacity onPress={() => respondToInvite(spendingGroup.id, 'accept')} style={styles.miniBtnAccept}>
                    <MaterialCommunityIcons name="check" size={16} color="#FFF" />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => respondToInvite(spendingGroup.id, 'reject')} style={styles.miniBtnReject}>
                    <MaterialCommunityIcons name="close" size={16} color="#FFF" />
                  </TouchableOpacity>
                </View>
              )}

              {/* Admin DUYỆT yêu cầu tham gia từ người khác */}
              {isAdmin && isPending && !isSelf && (
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TouchableOpacity
                    onPress={() => Alert.alert("Duyệt vào nhóm", `Chấp nhận ${m.name} vào nhóm?`, [
                      { text: "Hủy" },
                      { text: "✅ Chấp nhận", onPress: () => adminApproveJoinRequest(spendingGroup.id, m.userId, 'accept') }
                    ])}
                    style={styles.miniBtnAccept}
                  >
                    <MaterialCommunityIcons name="check" size={16} color="#FFF" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => Alert.alert("Từ chối", `Từ chối ${m.name} tham gia nhóm?`, [
                      { text: "Hủy" },
                      { text: "Từ chối", onPress: () => adminApproveJoinRequest(spendingGroup.id, m.userId, 'reject') }
                    ])}
                    style={styles.miniBtnReject}
                  >
                    <MaterialCommunityIcons name="close" size={16} color="#FFF" />
                  </TouchableOpacity>
                </View>
              )}

              {/* Admin Actions (cho member đã active) */}
              {isAdmin && !isPending && m.userId !== spendingGroup.adminId && (
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <TouchableOpacity onPress={() => handleSetQuota(m.userId, m.name || 'User')} style={{ marginRight: 10 }}>
                    <MaterialCommunityIcons name="cog-outline" size={22} color={Colors.brand.blue} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => Alert.alert("Xác nhận", `Xóa ${m.name} khỏi nhóm?`, [{ text: "Hủy" }, { text: "Xóa", onPress: () => removeMember(m.userId, m.name || 'User') }])}>
                    <MaterialCommunityIcons name="minus-circle-outline" size={22} color={Colors.error} />
                  </TouchableOpacity>
                </View>
              )}
            </View>

          </View>
        );
      })}
    </ScrollView>
  );
};

// --- 3. WALLETS TAB ---
export const SpendingGroupWallets = ({ isAdmin }: { isAdmin: boolean }) => {
  const { getSpendingGroupWallets, activeSpendingGroupId, createSharedWallet, deleteSharedWallet } = useSpendingGroupStore();
  const { user } = useAuthStore();
  const wallets = getSpendingGroupWallets(activeSpendingGroupId || undefined);

  const handleCreateWallet = () => {
    Alert.prompt(
      "Tạo Quỹ chung",
      "Nhập tên ví (VD: Quỹ ăn chơi, Tiền điện...):",
      [
        { text: "Hủy" },
        {
          text: "Tạo",
          onPress: (name?: string) => {
            if (name && user) {
              createSharedWallet({
                name,
                type: 'cash',
                initialBalance: 0,
                createdBy: user.id
              });
            }
          }
        }
      ]
    );
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 80 }}>
      <View style={styles.sectionHeader}>
        <Text style={styles.cardTitle}>Ví & Quỹ dùng chung</Text>
        {isAdmin && (
          <TouchableOpacity onPress={handleCreateWallet}>
            <MaterialCommunityIcons name="plus-circle" size={24} color={Colors.brand.purple} />
          </TouchableOpacity>
        )}
      </View>

      {wallets.length === 0 ? (
        <View style={styles.emptyCard}>
          <MaterialCommunityIcons name="wallet-outline" size={40} color={Colors.border.default} />
          <Text style={styles.emptyText}>Chưa có quỹ chung nào.</Text>
        </View>
      ) : (
        wallets.map(w => (
          <View key={w.id} style={styles.walletCard}>
            <View style={styles.walletIconBox}>
              <MaterialCommunityIcons name="safe-square-outline" size={24} color={Colors.brand.purple} />
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.memberName}>{w.name}</Text>
              <Text style={styles.memberSub}>{w.type.toUpperCase()}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.walletBalance}>{formatCurrencyFull(w.balance)}</Text>
              {isAdmin && (
                <TouchableOpacity style={{ marginTop: 4 }} onPress={() => Alert.alert("Xác nhận", `Xóa ví ${w.name}?`, [{ text: "Hủy" }, { text: "Xóa", onPress: () => deleteSharedWallet(w.id, w.name) }])}>
                  <Text style={{ color: Colors.error, fontSize: 11 }}>Xóa ví</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
};

// --- 4. STATS TAB ---
export const SpendingGroupStatsView = () => {
  const { getStats } = useSpendingGroupStore();
  const stats = getStats();

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 80 }}>
      <Text style={styles.cardTitle}>Chi tiêu theo thành viên</Text>
      {stats.byMember.length === 0 ? (
        <View style={styles.emptyCard}>
          <MaterialCommunityIcons name="chart-bar" size={40} color={Colors.border.default} />
          <Text style={styles.emptyText}>Chưa có dữ liệu chi tiêu.</Text>
        </View>
      ) : (
        stats.byMember.map(m => (
          <View key={m.userId} style={styles.statRow}>
            <View style={styles.rowBetween}>
              <Text style={styles.memberName}>{m.name}</Text>
              <Text style={styles.memberExpense}>-{formatCurrencyFull(m.expense)}</Text>
            </View>
            <View style={styles.statBarBg}>
              <View style={[styles.statBarFill, { width: `${(m.expense / (stats.totalExpense || 1)) * 100}%` }]} />
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  balanceCard: { backgroundColor: Colors.brand.purple, borderRadius: BorderRadius.xl, padding: 20, marginBottom: Spacing.lg },
  balanceLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 13, marginBottom: 4 },
  balanceValue: { color: '#FFF', fontSize: 28, fontWeight: '800', marginBottom: 20 },
  rowLine: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.2)', paddingTop: 15 },
  statItem: { flex: 1 },
  statLabel: { color: 'rgba(255,255,255,0.6)', fontSize: 11, marginBottom: 2 },
  statValue: { fontSize: 14, fontWeight: '700' },

  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  cardTitle: { ...Typography.bodyBold, color: Colors.text.primary },
  cardLabel: { fontSize: 12, color: Colors.text.hint, marginBottom: 8, fontWeight: '600' },

  logItem: { flexDirection: 'row', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Colors.border.default },
  logDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.brand.purple, marginTop: 6, marginRight: 12 },
  logContent: { fontSize: 14, color: Colors.text.primary, lineHeight: 20 },
  logTime: { fontSize: 11, color: Colors.text.hint, marginTop: 4 },

  inviteBox: { backgroundColor: '#FFF', padding: 16, borderRadius: BorderRadius.lg, marginBottom: 20, borderWidth: 1, borderColor: Colors.border.default },
  inputRow: { flexDirection: 'row', gap: 10 },
  flexInput: { flex: 1, backgroundColor: Colors.bg.secondary, borderRadius: 10, paddingHorizontal: 12, height: 44, borderWidth: 1, borderColor: Colors.border.default },
  addBtn: { backgroundColor: Colors.brand.purple, paddingHorizontal: 20, borderRadius: 10, justifyContent: 'center' },
  addBtnText: { color: '#FFF', fontWeight: 'bold' },

  memberItem: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', padding: 12, borderRadius: 16, marginBottom: 8, borderWidth: 1, borderColor: Colors.border.default },
  avatarMini: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.brand.purple, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  avatarText: { color: '#FFF', fontSize: 14, fontWeight: 'bold' },
  memberName: { fontSize: 15, fontWeight: '600', color: Colors.text.primary },
  memberSub: { fontSize: 12, color: Colors.text.hint },
  actionRow: { flexDirection: 'row', alignItems: 'center' },
  pendingBadge: { backgroundColor: Colors.bg.secondary, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, marginLeft: 6 },
  pendingText: { fontSize: 10, color: Colors.text.hint, fontWeight: '700' },

  miniBtnAccept: { backgroundColor: '#4ADE80', width: 28, height: 28, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  miniBtnReject: { backgroundColor: '#F87171', width: 28, height: 28, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },

  walletCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFF', padding: 16, borderRadius: 16, marginBottom: 10, borderWidth: 1, borderColor: Colors.border.default },
  walletIconBox: { width: 44, height: 44, borderRadius: 12, backgroundColor: `${Colors.brand.purple}10`, justifyContent: 'center', alignItems: 'center' },
  walletBalance: { fontWeight: '700', color: Colors.text.primary, fontSize: 15 },

  statRow: { marginBottom: 18 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  statBarBg: { height: 8, backgroundColor: Colors.bg.secondary, borderRadius: 4, marginTop: 8, overflow: 'hidden' },
  statBarFill: { height: '100%', backgroundColor: Colors.brand.purple, borderRadius: 4 },
  memberExpense: { fontSize: 13, fontWeight: '700', color: Colors.error },

  emptyCard: { padding: 40, alignItems: 'center', justifyContent: 'center' },
  emptyText: { textAlign: 'center', color: Colors.text.hint, marginTop: 12, fontSize: 13 },
});
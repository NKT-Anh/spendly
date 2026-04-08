// ============================================================
// SPENDLY - FamilyDetailScreen
// Hero + 3 tabs: Transactions | Members | Stats
// FAB with Expense / Contribute sub-actions
// ============================================================
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { RouteProp, useRoute } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { RootStackParamList } from '../../navigation/RootNavigator';
import { BorderRadius, Colors, Spacing, Typography } from '../../constants/colors';
import { useFamilyDetail } from '../../hooks/useFamilyDetail';
import { useAuthStore } from '../../store/authStore';
import { useFamilyStore } from '../../store/familyStore';
import { formatCurrencyFull } from '../../utils/formatters';

import { AddTransactionModal } from './components/AddTransactionModal';
import { FamilyStatsView } from './components/FamilyStatsView';
import { MemberCard } from './components/MemberCard';
import { TransactionItem } from './components/TransactionItem';
import { CustomAlertModal, CustomAlertModalProps } from '../../components/CustomAlertModal';
import type { FamilyTransaction } from '../../types';

type RouteType = RouteProp<RootStackParamList, 'FamilyDetail'>;
type TabKey = 'transactions' | 'members' | 'stats';

// ─── Gradient palette (same as list) ─────────────────────────
const GRADIENTS: [string, string, string][] = [
  ['#6D28D9', '#7C3AED', '#3B82F6'],
  ['#047857', '#059669', '#06B6D4'],
  ['#9D174D', '#BE185D', '#F97316'],
  ['#1E40AF', '#1D4ED8', '#0EA5E9'],
  ['#B45309', '#D97706', '#10B981'],
];

const pickGradient = (id: string): [string, string, string] =>
  GRADIENTS[id.split('').reduce((a, c) => a + c.charCodeAt(0), 0) % GRADIENTS.length];

const TABS: { key: TabKey; label: string; icon: any }[] = [
  { key: 'transactions', label: 'Giao dịch', icon: 'swap-horizontal' },
  { key: 'members',      label: 'Thành viên', icon: 'account-group' },
  { key: 'stats',        label: 'Thống kê',   icon: 'chart-bar' },
];

// ─── FamilyDetailScreen ───────────────────────────────────────
export const FamilyDetailScreen: React.FC = () => {
  const route = useRoute<RouteType>();
  const { familyId } = route.params;
  const { user } = useAuthStore();
  const store = useFamilyStore();

  const { family, members, transactions, stats, isOwner, myMember, loading } =
    useFamilyDetail(familyId, user?.id);

  const [activeTab, setActiveTab] = useState<TabKey>('transactions');
  const [showTxModal, setShowTxModal] = useState(false);
  const [txModalType, setTxModalType] = useState<'expense' | 'income'>('expense');
  const [showFab, setShowFab] = useState(false);
  const [editingTx, setEditingTx] = useState<FamilyTransaction | null>(null);

  // Invite states
  const [inviteEmail, setInviteEmail] = useState('');
  const [isInviting, setIsInviting] = useState(false);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');

  // Alert Modal state
  const [alertConfig, setAlertConfig] = useState<CustomAlertModalProps>({
    visible: false,
    mode: 'notify',
    title: '',
    message: '',
  });

  const closeAlert = () => setAlertConfig(prev => ({ ...prev, visible: false }));

  const tabAnim = useRef(new Animated.Value(0)).current;

  const onTabPress = (key: TabKey) => {
    const idx = TABS.findIndex((t) => t.key === key);
    Animated.spring(tabAnim, {
      toValue: idx,
      useNativeDriver: false,
      tension: 60,
      friction: 12,
    }).start();
    setActiveTab(key);
  };

  const openTxModal = (type: 'expense' | 'income') => {
    setEditingTx(null);  // ensure create mode
    setTxModalType(type);
    setShowFab(false);
    setShowTxModal(true);
  };

  const openEditModal = (tx: FamilyTransaction) => {
    setEditingTx(tx);
    setTxModalType(tx.type);
    setShowTxModal(true);
  };

  const handleAddTx = async (payload: {
    type: 'income' | 'expense';
    amount: number;
    category: string;
    note: string;
    date: string;
    month: string;
  }) => {
    if (!user) return;

    if (editingTx) {
      // EDIT mode — update only the mutable fields
      await store.updateTransaction(editingTx.id, {
        type: payload.type,
        amount: payload.amount,
        category: payload.category,
        note: payload.note,
      });
      setEditingTx(null);
    } else {
      // CREATE mode
      const tx: Omit<FamilyTransaction, 'id'> = {
        familyId,
        userId: user.id,
        userName: user.name,
        createdAt: Date.now(),
        ...payload,
      };
      await store.addTransaction(tx);
    }
  };

  const handleDeleteTx = async (tx: FamilyTransaction) => {
    try {
      await store.deleteTransaction(tx.id);
    } catch (e: any) {
      Alert.alert('Lỗi', e.message);
    }
  };

  const handleApprove = async (memberId: string) => {
    if (!user || !family) return;
    try {
      await store.approveRequest(memberId, user.id, family.ownerId);
    } catch (e: any) {
      Alert.alert('Lỗi', e.message);
    }
  };

  const handleReject = async (memberId: string) => {
    if (!user || !family) return;
    try {
      await store.rejectRequest(memberId, user.id, family.ownerId);
    } catch (e: any) {
      Alert.alert('Lỗi', e.message);
    }
  };

  const handleRemove = async (memberId: string, userName: string) => {
    if (!user || !family) return;
    setAlertConfig({
      visible: true,
      mode: 'confirm',
      tone: 'warning',
      title: 'Xóa thành viên',
      message: `Bạn có chắc chắn muốn xóa ${userName} khỏi nhóm gia đình không?`,
      confirmText: 'Xóa',
      cancelText: 'Hủy',
      onConfirm: async () => {
        closeAlert();
        try {
          await store.removeMember(memberId, user.id, family.ownerId);
        } catch (e: any) {
          setAlertConfig({
            visible: true,
            mode: 'notify',
            tone: 'error',
            title: 'Lỗi',
            message: e.message,
            onConfirm: closeAlert,
          });
        }
      },
      onCancel: closeAlert,
    });
  };

  const handleCopyCode = () => {
    if (!family) return;
    Alert.alert(
      '🔑 Mã mời',
      `Mã mời nhóm: ${family.inviteCode}\n\nSao chép mã và gửi cho người thân để họ tham gia nhóm.`,
      [{ text: 'Đã hiểu' }]
    );
  };

  const handleInviteByEmail = async () => {
    if (!familyId || !inviteEmail.trim()) return;
    setIsInviting(true);
    try {
      await store.inviteMemberByEmail(familyId, inviteEmail.trim());
      setInviteEmail('');
      Alert.alert('Thành công', `Đã gửi lời mời tham gia nhóm tới ${inviteEmail.trim()}`);
    } catch (e: any) {
      Alert.alert('Lỗi', e.message);
    } finally {
      setIsInviting(false);
    }
  };

  if (loading || !family) {
    return (
      <View style={ds.loading}>
        <ActivityIndicator size="large" color={Colors.brand.purple} />
      </View>
    );
  }

  const gradient = pickGradient(familyId);
  const pendingCount = members.filter((m) => m.status === 'pending').length;

  return (
    <SafeAreaView style={ds.container} edges={['bottom']}>
      <AddTransactionModal
        visible={showTxModal}
        onClose={() => { setShowTxModal(false); setEditingTx(null); }}
        onSubmit={handleAddTx}
        initialType={txModalType}
        currentBalance={stats.balance}
        editTransaction={editingTx}
      />

      <CustomAlertModal {...alertConfig} />

      {/* HERO */}
      <LinearGradient
        colors={gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={ds.hero}
      >
        {/* Avatar */}
        <View style={ds.heroAvatar}>
          <Text style={ds.heroAvatarText}>{family.name.charAt(0).toUpperCase()}</Text>
        </View>

        <View style={{ flex: 1 }}>
          <Text style={ds.heroName}>{family.name}</Text>
          <Text style={ds.heroOwner}>
            {members.filter(m => m.status === 'active').length} thành viên • Vai trò: {myMember?.role === 'owner' ? 'Chủ nhóm' : 'Thành viên'}
          </Text>

          {/* Chips row */}
          <View style={ds.chipRow}>
            {/* Balance chip */}
            <View style={ds.chip}>
              <MaterialCommunityIcons name="bank" size={12} color="rgba(255,255,255,0.8)" />
              <Text style={ds.chipText}>
                {stats.balance >= 0 ? '+' : '−'}{formatCurrencyFull(Math.abs(stats.balance))}
              </Text>
            </View>

            {/* Invite code chip (tap to copy) */}
            <TouchableOpacity style={[ds.chip, ds.codeChip]} onPress={handleCopyCode} activeOpacity={0.7}>
              <MaterialCommunityIcons name="key-variant" size={12} color="rgba(255,255,255,0.8)" />
              <Text style={ds.chipText}>{family.inviteCode}</Text>
              <MaterialCommunityIcons name="content-copy" size={11} color="rgba(255,255,255,0.6)" />
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>

      {/* TAB BAR */}
      <View style={ds.tabBar}>
        {TABS.map((tab, idx) => {
          const focused = activeTab === tab.key;
          const hasBadge = tab.key === 'members' && pendingCount > 0;
          return (
            <TouchableOpacity
              key={tab.key}
              style={ds.tabItem}
              onPress={() => onTabPress(tab.key)}
            >
              <View>
                <MaterialCommunityIcons
                  name={tab.icon}
                  size={20}
                  color={focused ? Colors.brand.purple : '#94A3B8'}
                />
                {hasBadge && (
                  <View style={ds.tabBadge}>
                    <Text style={ds.tabBadgeText}>{pendingCount}</Text>
                  </View>
                )}
              </View>
              <Text style={[ds.tabLabel, focused && ds.tabLabelActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
        {/* Sliding indicator */}
        <Animated.View
          style={[
            ds.indicator,
            {
              left: tabAnim.interpolate({
                inputRange: [0, 1, 2],
                outputRange: ['0%', '33.33%', '66.66%'],
              }),
            },
          ]}
        />
      </View>

      {/* CONTENT */}
      <ScrollView
        contentContainerStyle={ds.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ── Transactions tab ─── */}
        {activeTab === 'transactions' && (
          <>
            {/* Search Bar */}
            {transactions.length > 0 && (
              <View style={ds.searchBox}>
                <MaterialCommunityIcons name="magnify" size={20} color={Colors.text.hint} />
                <TextInput
                  style={ds.searchInput}
                  placeholder="Tìm kiếm giao dịch, người nạp..."
                  placeholderTextColor={Colors.text.hint}
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  clearButtonMode="while-editing"
                />
              </View>
            )}

            {transactions.length === 0 ? (
              <View style={ds.emptyState}>
                <MaterialCommunityIcons
                  name="swap-horizontal"
                  size={52}
                  color={Colors.border.default}
                />
                <Text style={ds.emptyTitle}>Chưa có giao dịch</Text>
                <Text style={ds.emptyDesc}>
                  Nhấn nút ➕ bên dưới để thêm chi tiêu hoặc đóng góp
                </Text>
                <TouchableOpacity
                  style={ds.emptyAddBtn}
                  onPress={() => openTxModal('expense')}
                >
                  <LinearGradient
                    colors={['#EF4444', '#F97316']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={ds.emptyAddGrad}
                  >
                    <MaterialCommunityIcons name="plus" size={18} color="#FFF" />
                    <Text style={ds.emptyAddText}>Thêm chi tiêu đầu tiên</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            ) : (
              transactions
                .filter(tx => 
                  tx.category.toLowerCase().includes(searchQuery.toLowerCase()) || 
                  tx.userName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                  (tx.note || '').toLowerCase().includes(searchQuery.toLowerCase())
                )
                .map((tx) => (
                  <TransactionItem
                    key={tx.id}
                    transaction={tx}
                    isCurrentUser={tx.userId === user?.id}
                    isOwner={isOwner}
                    onEdit={openEditModal}
                    onDelete={handleDeleteTx}
                  />
                ))
            )}
          </>
        )}

        {/* ── Members tab ─── */}
        {activeTab === 'members' && (
          <>
            {/* Invite Box (Owner only) */}
            {isOwner && (
              <View style={ds.inviteCard}>
                <Text style={ds.inviteLabel}>Mời thành viên qua Email</Text>
                <View style={ds.inviteRow}>
                  <TextInput
                    style={ds.inviteInput}
                    placeholder="nguyenvan@gmail.com"
                    placeholderTextColor={Colors.text.hint}
                    value={inviteEmail}
                    onChangeText={setInviteEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                  />
                  <TouchableOpacity
                    style={ds.inviteBtn}
                    onPress={handleInviteByEmail}
                    disabled={isInviting || !inviteEmail.trim()}
                  >
                    {isInviting ? (
                      <ActivityIndicator size="small" color="#FFF" />
                    ) : (
                      <Text style={ds.inviteBtnText}>Mời</Text>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {members.length === 0 ? (
              <View style={ds.emptyState}>
                <MaterialCommunityIcons
                  name="account-group-outline"
                  size={52}
                  color={Colors.border.default}
                />
                <Text style={ds.emptyTitle}>Chưa có thành viên</Text>
                <Text style={ds.emptyDesc}>
                  Chia sẻ mã mời <Text style={{ fontWeight: '800', color: Colors.brand.purple }}>{family.inviteCode}</Text> để mời người thân tham gia
                </Text>
                <TouchableOpacity style={ds.copyCodeBtn} onPress={handleCopyCode}>
                  <MaterialCommunityIcons name="content-copy" size={16} color={Colors.brand.purple} />
                  <Text style={ds.copyCodeText}>Sao chép mã mời</Text>
                </TouchableOpacity>
              </View>
            ) : (
              members.map((m) => (
                <MemberCard
                  key={m.id}
                  member={m}
                  isOwner={isOwner}
                  isCurrentUser={m.userId === user?.id}
                  onApprove={handleApprove}
                  onReject={handleReject}
                  onRemove={handleRemove}
                />
              ))
            )}
          </>
        )}

        {/* ── Stats tab ─── */}
        {activeTab === 'stats' && (
          <FamilyStatsView
            stats={stats}
            currentUserName={user?.name ?? ''}
          />
        )}
      </ScrollView>

      {/* FAB */}
      <View style={ds.fabArea} pointerEvents="box-none">
        {showFab && (
          <>
            <Pressable style={ds.fabOverlay} onPress={() => setShowFab(false)} />
            <TouchableOpacity
              style={ds.fabSubBtn}
              onPress={() => openTxModal('income')}
            >
              <LinearGradient colors={['#10B981', '#06B6D4']} style={ds.fabSubIcon}>
                <MaterialCommunityIcons name="hand-coin" size={18} color="#FFF" />
              </LinearGradient>
              <View style={ds.fabSubLabel}>
                <Text style={ds.fabSubTitle}>Đóng góp</Text>
                <Text style={ds.fabSubDesc}>Nạp tiền vào quỹ nhóm</Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              style={ds.fabSubBtn}
              onPress={() => openTxModal('expense')}
            >
              <LinearGradient colors={['#EF4444', '#F97316']} style={ds.fabSubIcon}>
                <MaterialCommunityIcons name="minus-circle" size={18} color="#FFF" />
              </LinearGradient>
              <View style={ds.fabSubLabel}>
                <Text style={ds.fabSubTitle}>Chi tiêu</Text>
                <Text style={ds.fabSubDesc}>Ghi nhận khoản chi</Text>
              </View>
            </TouchableOpacity>
          </>
        )}
        <TouchableOpacity onPress={() => setShowFab((v) => !v)} activeOpacity={0.85}>
          <LinearGradient
            colors={[Colors.brand.purple, Colors.brand.blue]}
            style={ds.fab}
          >
            <MaterialCommunityIcons
              name={showFab ? 'close' : 'plus'}
              size={28}
              color="#FFF"
            />
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

// ─── Styles ───────────────────────────────────────────────────
const ds = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg.secondary },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  hero: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 18,
    paddingBottom: 20,
    gap: 14,
  },
  heroAvatar: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.4)',
    flexShrink: 0,
  },
  heroAvatarText: { color: '#FFF', fontSize: 24, fontWeight: '800' },
  heroName: { color: '#FFF', fontSize: 18, fontWeight: '800' },
  heroOwner: { color: 'rgba(255,255,255,0.7)', fontSize: 12, marginTop: 2, marginBottom: 8 },
  chipRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  codeChip: { backgroundColor: 'rgba(255,255,255,0.25)' },
  chipText: { color: '#FFF', fontSize: 12, fontWeight: '700' },

  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#FFF',
    borderBottomWidth: 1,
    borderBottomColor: Colors.border.default,
  },
  tabItem: { flex: 1, paddingVertical: 11, alignItems: 'center', gap: 3 },
  tabLabel: { fontSize: 10, fontWeight: '600', color: '#94A3B8' },
  tabLabelActive: { color: Colors.brand.purple },
  tabBadge: {
    position: 'absolute',
    top: -4,
    right: -8,
    backgroundColor: Colors.error,
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
  },
  tabBadgeText: { color: '#FFF', fontSize: 9, fontWeight: '800' },
  indicator: {
    position: 'absolute',
    bottom: 0,
    width: '33.33%',
    height: 3,
    backgroundColor: Colors.brand.purple,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
  },

  content: { padding: Spacing.md, paddingBottom: 120 },

  emptyState: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: 20 },
  emptyTitle: { ...Typography.h3, color: Colors.text.primary, marginTop: 16, marginBottom: 8 },
  emptyDesc: { fontSize: 13, color: Colors.text.secondary, textAlign: 'center', lineHeight: 20, marginBottom: 24 },
  emptyAddBtn: { width: '100%', borderRadius: BorderRadius.full, overflow: 'hidden' },
  emptyAddGrad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14 },
  emptyAddText: { color: '#FFF', fontWeight: '700', fontSize: 14 },
  copyCodeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: BorderRadius.full,
    borderWidth: 1.5,
    borderColor: `${Colors.brand.purple}40`,
    backgroundColor: `${Colors.brand.purple}10`,
  },
  copyCodeText: { color: Colors.brand.purple, fontWeight: '700' },

  // FAB
  fabArea: {
    position: 'absolute',
    right: 20,
    bottom: 80,
    alignItems: 'flex-end',
    gap: 10,
  },
  fabOverlay: { ...StyleSheet.absoluteFillObject, zIndex: -1 },
  fabSubBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFF',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  fabSubIcon: { width: 36, height: 36, borderRadius: 11, justifyContent: 'center', alignItems: 'center' },
  fabSubLabel: {},
  fabSubTitle: { fontSize: 13, fontWeight: '700', color: Colors.text.primary },
  fabSubDesc: { fontSize: 11, color: Colors.text.secondary },
  fab: {
    width: 58,
    height: 58,
    borderRadius: 29,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: Colors.brand.purple,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
  },

  // Invite section
  inviteCard: {
    backgroundColor: '#FFF',
    borderRadius: BorderRadius.lg,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  inviteLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text.secondary,
    marginBottom: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  inviteRow: {
    flexDirection: 'row',
    gap: 10,
  },
  inviteInput: {
    flex: 1,
    height: 44,
    backgroundColor: Colors.bg.secondary,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 14,
    color: Colors.text.primary,
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  inviteBtn: {
    backgroundColor: Colors.brand.purple,
    paddingHorizontal: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 70,
  },
  inviteBtnText: {
    color: '#FFF',
    fontWeight: '700',
    fontSize: 14,
  },

  // Search box
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF',
    borderRadius: BorderRadius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.border.default,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: Colors.text.primary,
    padding: 0,
  },
});

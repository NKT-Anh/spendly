// ============================================================
// SPENDLY - SpendingGroupScreen (Telegram-Style Group List)
// Danh sách nhóm chi tiêu, phong cách Telegram
// ============================================================
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BorderRadius, Colors, Spacing, Typography } from '../constants/colors';
import type { RootStackParamList } from '../navigation/RootNavigator';
import { useAuthStore } from '../store/authStore';
import { useSpendingGroupStore } from '../store/spendingGroupStore';
import type { SpendingGroup } from '../types';

type NavType = NativeStackNavigationProp<RootStackParamList, 'SpendingGroup'>;

// ============================================================
// Gradient bảng màu cho avatar nhóm
// ============================================================
const GROUP_GRADIENTS: readonly [string, string][] = [
  ['#8B5CF6', '#3B82F6'],
  ['#EC4899', '#F97316'],
  ['#10B981', '#06B6D4'],
  ['#EF4444', '#EC4899'],
  ['#3B82F6', '#06B6D4'],
  ['#F97316', '#EAB308'],
  ['#14B8A6', '#8B5CF6'],
  ['#6366F1', '#EC4899'],
];

export const getGroupGradient = (groupId: string): readonly [string, string] => {
  const hash = groupId.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
  return GROUP_GRADIENTS[hash % GROUP_GRADIENTS.length];
};

// ============================================================
// InputModal — Tạo hoặc Tham gia nhóm
// ============================================================
type ModalMode = 'create' | 'join' | null;

const InputModal = ({
  visible,
  mode,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  mode: ModalMode;
  onClose: () => void;
  onSubmit: (value: string) => Promise<void>;
}) => {
  const [value, setValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isCreate = mode === 'create';

  const handleSubmit = async () => {
    if (!value.trim()) {
      setError(isCreate ? 'Vui lòng nhập tên nhóm' : 'Vui lòng nhập tên nhóm cần tham gia');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await onSubmit(value.trim());
      setValue('');
      onClose();
    } catch (e: any) {
      setError(e.message || 'Đã xảy ra lỗi');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => { setValue(''); setError(''); onClose(); };

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <KeyboardAvoidingView
        style={ls.modalBackdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={ls.modalCard}>
          {/* Drag handle */}
          <View style={ls.dragHandle} />

          <LinearGradient
            colors={isCreate ? ['#8B5CF6', '#3B82F6'] : ['#3B82F6', '#06B6D4']}
            style={ls.modalIconBox}
          >
            <MaterialCommunityIcons
              name={isCreate ? 'account-multiple-plus' : 'account-search'}
              size={28}
              color="#FFF"
            />
          </LinearGradient>

          <Text style={ls.modalTitle}>{isCreate ? 'Tạo nhóm mới' : 'Tham gia nhóm'}</Text>
          <Text style={ls.modalSub}>
            {isCreate
              ? 'Đặt tên và quản lý nhóm chi tiêu của bạn'
              : 'Nhập đúng tên nhóm để gửi yêu cầu tham gia'}
          </Text>

          <TextInput
            style={[ls.modalInput, error ? { borderColor: Colors.error } : {}]}
            placeholder={isCreate ? 'VD: Gia đình, Du lịch 2026...' : 'Nhập chính xác tên nhóm'}
            placeholderTextColor={Colors.text.disabled}
            value={value}
            onChangeText={(t) => { setValue(t); setError(''); }}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={handleSubmit}
          />
          {error ? <Text style={ls.modalError}>{error}</Text> : null}
          {!isCreate && (
            <View style={ls.hintBox}>
              <MaterialCommunityIcons name="information-outline" size={13} color={Colors.brand.blue} />
              <Text style={ls.hintText}>Tên nhóm phân biệt chữ hoa/thường</Text>
            </View>
          )}

          <View style={ls.modalActions}>
            <TouchableOpacity style={ls.cancelBtn} onPress={handleClose} disabled={loading}>
              <Text style={ls.cancelBtnText}>Hủy</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[ls.submitBtn, { backgroundColor: isCreate ? Colors.brand.purple : Colors.brand.blue }]}
              onPress={handleSubmit}
              disabled={loading}
            >
              {loading
                ? <ActivityIndicator size="small" color="#FFF" />
                : <Text style={ls.submitBtnText}>{isCreate ? 'Tạo nhóm' : 'Gửi yêu cầu'}</Text>
              }
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

// ============================================================
// GroupListItem — Một hàng nhóm phong cách Telegram
// ============================================================
const GroupListItem = ({
  group,
  userId,
  onPress,
}: {
  group: SpendingGroup;
  userId: string;
  onPress: () => void;
}) => {
  const myMember = group.members.find(m => m.userId === userId);
  const isPending = myMember?.status === 'pending';
  const isAdmin = myMember?.role === 'admin';
  const activeCount = group.members.filter(m => m.status === 'active').length;
  const pendingCount = group.members.filter(m => m.status === 'pending').length;
  const gradient = getGroupGradient(group.id);
  const initial = group.name.charAt(0).toUpperCase();

  return (
    <TouchableOpacity
      style={[ls.groupItem, isPending && ls.groupItemPending]}
      onPress={!isPending ? onPress : undefined}
      activeOpacity={isPending ? 1 : 0.7}
    >
      {/* Avatar */}
      <View style={ls.avatarWrap}>
        <LinearGradient
          colors={isPending ? ['#94A3B8', '#CBD5E1'] : [gradient[0], gradient[1]]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={ls.avatar}
        >
          <Text style={ls.avatarText}>{initial}</Text>
        </LinearGradient>
        {/* Admin crown badge */}
        {isAdmin && !isPending && (
          <View style={ls.crownBadge}>
            <MaterialCommunityIcons name="crown" size={10} color="#FFF" />
          </View>
        )}
      </View>

      {/* Info */}
      <View style={ls.groupInfo}>
        <View style={ls.groupTopRow}>
          <Text style={ls.groupName} numberOfLines={1}>{group.name}</Text>
          {isPending
            ? (
              <View style={ls.pendingChip}>
                <MaterialCommunityIcons name="clock-outline" size={11} color="#F59E0B" />
                <Text style={ls.pendingChipText}>Chờ duyệt</Text>
              </View>
            )
            : pendingCount > 0 && isAdmin
              ? (
                <View style={ls.notifBadge}>
                  <Text style={ls.notifBadgeText}>{pendingCount}</Text>
                </View>
              )
              : null
          }
        </View>

        <View style={ls.groupBottomRow}>
          <Text style={ls.groupSub} numberOfLines={1}>
            {isPending
              ? 'Yêu cầu tham gia đang chờ trưởng nhóm duyệt'
              : `${activeCount} thành viên · ${isAdmin ? 'Quản trị viên' : 'Thành viên'}`
            }
          </Text>
          {!isPending && (
            <MaterialCommunityIcons name="chevron-right" size={18} color={Colors.text.disabled} />
          )}
        </View>

        {/* Bottom divider */}
        <View style={ls.divider} />
      </View>
    </TouchableOpacity>
  );
};

// ============================================================
// SpendingGroupScreen — Danh sách Telegram-style
// ============================================================
export const SpendingGroupScreen: React.FC = () => {
  const navigation = useNavigation<NavType>();
  const { user } = useAuthStore();
  const {
    spendingGroups,
    isLoading,
    createSpendingGroup,
    requestToJoinGroup,
  } = useSpendingGroupStore();

  const [search, setSearch] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [modalMode, setModalMode] = useState<ModalMode>(null);
  const [showFabMenu, setShowFabMenu] = useState(false);

  // Tách nhóm active và pending
  const { activeGroups, pendingGroups } = useMemo(() => {
    const filtered = search.trim()
      ? spendingGroups.filter(g => g.name.toLowerCase().includes(search.toLowerCase()))
      : spendingGroups;

    const activeGroups = filtered.filter(g =>
      g.members.some(m => m.userId === user?.id && m.status === 'active')
    );
    const pendingGroups = filtered.filter(g =>
      g.members.some(m => m.userId === user?.id && m.status === 'pending')
    );

    return { activeGroups, pendingGroups };
  }, [spendingGroups, user?.id, search]);

  const handleCreate = async (name: string) => {
    if (!user) throw new Error('Chưa đăng nhập');
    await createSpendingGroup({ adminUserId: user.id, adminName: user.name, name });
  };

  const handleJoin = async (groupName: string) => {
    await requestToJoinGroup(groupName);
    Alert.alert(
      'Đã gửi yêu cầu ✅',
      'Trưởng nhóm sẽ duyệt yêu cầu của bạn sớm nhất có thể.',
      [{ text: 'OK' }]
    );
  };

  const handleGroupPress = (group: SpendingGroup) => {
    navigation.navigate('SpendingGroupDetail', {
      groupId: group.id,
      groupName: group.name,
    });
  };

  // Section data
  const sections = [
    ...(activeGroups.length > 0
      ? [{ title: 'Nhóm của tôi', data: activeGroups, type: 'active' }]
      : []),
    ...(pendingGroups.length > 0
      ? [{ title: 'Đang chờ duyệt', data: pendingGroups, type: 'pending' }]
      : []),
  ];

  // ---- Empty State ----
  const isEmpty = spendingGroups.length === 0;

  return (
    <SafeAreaView style={ls.container} edges={['bottom']}>
      <InputModal
        visible={modalMode !== null}
        mode={modalMode}
        onClose={() => setModalMode(null)}
        onSubmit={modalMode === 'create' ? handleCreate : handleJoin}
      />

      {/* === Search Bar === */}
      {showSearch && (
        <View style={ls.searchBar}>
          <MaterialCommunityIcons name="magnify" size={20} color={Colors.text.hint} />
          <TextInput
            style={ls.searchInput}
            placeholder="Tìm kiếm nhóm..."
            placeholderTextColor={Colors.text.disabled}
            value={search}
            onChangeText={setSearch}
            autoFocus
          />
          <TouchableOpacity onPress={() => { setShowSearch(false); setSearch(''); }}>
            <MaterialCommunityIcons name="close-circle" size={18} color={Colors.text.hint} />
          </TouchableOpacity>
        </View>
      )}

      {/* === Loading === */}
      {isLoading && (
        <View style={ls.loadingRow}>
          <ActivityIndicator size="small" color={Colors.brand.purple} />
          <Text style={ls.loadingText}>Đang tải nhóm...</Text>
        </View>
      )}

      {isEmpty && !isLoading ? (
        /* === Empty State === */
        <View style={ls.emptyWrap}>
          <LinearGradient
            colors={['#8B5CF6', '#3B82F6']}
            style={ls.emptyIconCircle}
          >
            <MaterialCommunityIcons name="account-group-outline" size={52} color="#FFF" />
          </LinearGradient>
          <Text style={ls.emptyTitle}>Chưa có nhóm nào</Text>
          <Text style={ls.emptyDesc}>
            Tạo nhóm hoặc tham gia nhóm bạn bè để quản lý chi tiêu chung một cách dễ dàng.
          </Text>
          <TouchableOpacity
            style={ls.emptyCreateBtn}
            onPress={() => setModalMode('create')}
          >
            <LinearGradient colors={['#8B5CF6', '#3B82F6']} style={ls.btnGradient}>
              <MaterialCommunityIcons name="plus-circle-outline" size={18} color="#FFF" />
              <Text style={ls.emptyCreateBtnText}>Tạo nhóm đầu tiên</Text>
            </LinearGradient>
          </TouchableOpacity>
          <TouchableOpacity
            style={ls.emptyJoinBtn}
            onPress={() => setModalMode('join')}
          >
            <MaterialCommunityIcons name="account-search-outline" size={18} color={Colors.brand.blue} />
            <Text style={ls.emptyJoinBtnText}>Tham gia nhóm có sẵn</Text>
          </TouchableOpacity>
        </View>
      ) : (
        /* === Group List === */
        <SectionList
          sections={sections}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 160 }}
          stickySectionHeadersEnabled={false}
          renderSectionHeader={({ section }) => (
            <View style={ls.sectionHeader}>
              <Text style={ls.sectionTitle}>{section.title}</Text>
              <Text style={ls.sectionCount}>{section.data.length}</Text>
            </View>
          )}
          renderItem={({ item }) => (
            <GroupListItem
              group={item}
              userId={user?.id ?? ''}
              onPress={() => handleGroupPress(item)}
            />
          )}
          ListHeaderComponent={
            !isLoading && !isEmpty && !showSearch
              ? (
                <TouchableOpacity style={ls.searchTrigger} onPress={() => setShowSearch(true)}>
                  <MaterialCommunityIcons name="magnify" size={16} color={Colors.text.hint} />
                  <Text style={ls.searchTriggerText}>Tìm kiếm nhóm...</Text>
                </TouchableOpacity>
              )
              : null
          }
        />
      )}

      {/* === FAB Button === */}
      {!isEmpty && (
        <View style={ls.fabArea}>
          {showFabMenu && (
            <View style={ls.fabMenu}>
              <TouchableOpacity
                style={ls.fabMenuItem}
                onPress={() => { setShowFabMenu(false); setModalMode('create'); }}
              >
                <LinearGradient colors={['#8B5CF6', '#3B82F6']} style={ls.fabMenuIcon}>
                  <MaterialCommunityIcons name="plus" size={18} color="#FFF" />
                </LinearGradient>
                <Text style={ls.fabMenuText}>Tạo nhóm mới</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={ls.fabMenuItem}
                onPress={() => { setShowFabMenu(false); setModalMode('join'); }}
              >
                <LinearGradient colors={['#3B82F6', '#06B6D4']} style={ls.fabMenuIcon}>
                  <MaterialCommunityIcons name="account-search" size={18} color="#FFF" />
                </LinearGradient>
                <Text style={ls.fabMenuText}>Tham gia nhóm</Text>
              </TouchableOpacity>
            </View>
          )}
          {showFabMenu && (
            <TouchableOpacity style={ls.fabOverlay} onPress={() => setShowFabMenu(false)} />
          )}
          <TouchableOpacity
            onPress={() => setShowFabMenu(v => !v)}
            activeOpacity={0.85}
          >
            <LinearGradient
              colors={[Colors.brand.purple, Colors.brand.blue]}
              style={ls.fab}
            >
              <MaterialCommunityIcons
                name={showFabMenu ? 'close' : 'pencil'}
                size={24}
                color="#FFF"
              />
            </LinearGradient>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
};

// ============================================================
// Styles - List Screen
// ============================================================
const ls = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg.primary },

  // Loading
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
  },
  loadingText: { fontSize: 13, color: Colors.text.secondary },

  // Search
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.bg.secondary,
    marginHorizontal: Spacing.md,
    marginVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: Colors.text.primary,
    padding: 0,
  },
  searchTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.bg.secondary,
    marginHorizontal: Spacing.md,
    marginTop: Spacing.sm,
    marginBottom: 8,
    borderRadius: BorderRadius.full,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  searchTriggerText: { fontSize: 13, color: Colors.text.hint },

  // Section header
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingTop: 20,
    paddingBottom: 8,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  sectionCount: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.text.hint,
    backgroundColor: Colors.bg.secondary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
  },

  // Group item row
  groupItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: Spacing.md,
    backgroundColor: '#FFF',
  },
  groupItemPending: { opacity: 0.8 },
  avatarWrap: { position: 'relative', marginRight: 14 },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { color: '#FFF', fontSize: 22, fontWeight: '800' },
  crownBadge: {
    position: 'absolute',
    bottom: -2,
    right: -4,
    backgroundColor: '#F59E0B',
    borderRadius: 8,
    width: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#FFF',
  },

  groupInfo: { flex: 1, paddingRight: Spacing.md },
  groupTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
    paddingTop: Spacing.sm,
  },
  groupName: {
    ...Typography.bodyBold,
    color: Colors.text.primary,
    flex: 1,
    marginRight: 8,
  },
  pendingChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  pendingChipText: { fontSize: 10, fontWeight: '700', color: '#92400E' },
  notifBadge: {
    backgroundColor: Colors.brand.purple,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 5,
  },
  notifBadgeText: { color: '#FFF', fontSize: 11, fontWeight: '800' },
  groupBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: Spacing.sm,
  },
  groupSub: { fontSize: 13, color: Colors.text.secondary, flex: 1 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: Colors.border.default },

  // Empty state
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  emptyIconCircle: {
    width: 110,
    height: 110,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 28,
  },
  emptyTitle: { ...Typography.h3, color: Colors.text.primary, marginBottom: 10 },
  emptyDesc: {
    fontSize: 14,
    color: Colors.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
  },
  emptyCreateBtn: { width: '100%', borderRadius: BorderRadius.full, overflow: 'hidden', marginBottom: 12 },
  btnGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    paddingHorizontal: 28,
  },
  emptyCreateBtnText: { color: '#FFF', fontWeight: '700', fontSize: 15 },
  emptyJoinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: `${Colors.brand.blue}12`,
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: BorderRadius.full,
    width: '100%',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: `${Colors.brand.blue}40`,
  },
  emptyJoinBtnText: { color: Colors.brand.blue, fontWeight: '700', fontSize: 15 },

  // FAB
  fabArea: {
    position: 'absolute',
    right: 20,
    bottom: 80,
    alignItems: 'flex-end',
    gap: 12,
  },
  fabOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 0,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: Colors.brand.purple,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
  fabMenu: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    paddingVertical: 8,
    elevation: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    minWidth: 180,
    zIndex: 10,
  },
  fabMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  fabMenuIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fabMenuText: { fontSize: 14, fontWeight: '600', color: Colors.text.primary },

  // Modal
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 28,
    paddingBottom: Platform.OS === 'ios' ? 40 : 28,
    alignItems: 'center',
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.bg.tertiary,
    marginBottom: 20,
  },
  modalIconBox: {
    width: 64,
    height: 64,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: { ...Typography.h3, color: Colors.text.primary, marginBottom: 6 },
  modalSub: { fontSize: 13, color: Colors.text.secondary, marginBottom: 20, textAlign: 'center' },
  modalInput: {
    width: '100%',
    backgroundColor: Colors.bg.secondary,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: Colors.text.primary,
    borderWidth: 1.5,
    borderColor: Colors.border.default,
    marginBottom: 8,
  },
  modalError: { color: Colors.error, fontSize: 12, alignSelf: 'flex-start', marginBottom: 8 },
  hintBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: `${Colors.brand.blue}10`,
    padding: 10,
    borderRadius: 8,
    width: '100%',
    marginBottom: 20,
  },
  hintText: { fontSize: 12, color: Colors.brand.blue, flex: 1 },
  modalActions: { flexDirection: 'row', gap: 12, width: '100%', marginTop: 4 },
  cancelBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: Colors.bg.secondary,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  cancelBtnText: { fontSize: 14, fontWeight: '600', color: Colors.text.secondary },
  submitBtn: { flex: 2, paddingVertical: 13, borderRadius: 12, alignItems: 'center' },
  submitBtnText: { fontSize: 14, fontWeight: '700', color: '#FFF' },
});
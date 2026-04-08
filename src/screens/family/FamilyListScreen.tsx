// ============================================================
// SPENDLY - FamilyListScreen
// Telegram-style list of family groups + Create/Join modals
// ============================================================
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BorderRadius, Colors, Spacing, Typography } from '../../constants/colors';
import { useFamilies } from '../../hooks/useFamilies';
import type { RootStackParamList } from '../../navigation/RootNavigator';
import { useAuthStore } from '../../store/authStore';
import { useFamilyStore } from '../../store/familyStore';
import { CustomAlertModal } from '../../components/CustomAlertModal';
import type { Family } from '../../types';

type NavType = NativeStackNavigationProp<RootStackParamList>;

// ─── Gradient palette ────────────────────────────────────────
const GRADIENTS: [string, string][] = [
  ['#7C3AED', '#3B82F6'],
  ['#059669', '#06B6D4'],
  ['#BE185D', '#F97316'],
  ['#1D4ED8', '#0EA5E9'],
  ['#D97706', '#10B981'],
];

const pickGradient = (id: string): [string, string] =>
  GRADIENTS[id.split('').reduce((a, c) => a + c.charCodeAt(0), 0) % GRADIENTS.length];

// ─── Create Family Modal ─────────────────────────────────────
const CreateFamilyModal = ({
  visible,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (name: string) => Promise<void>;
}) => {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleClose = () => { setName(''); setError(''); onClose(); };

  const handleSubmit = async () => {
    if (!name.trim()) { setError('Nhập tên nhóm gia đình'); return; }
    setError('');
    setLoading(true);
    try {
      await onSubmit(name.trim());
      setName('');
      onClose();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <Pressable style={ms.backdrop} onPress={handleClose}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1, justifyContent: 'flex-end' }}
        >
          <Pressable style={ms.sheet} onPress={(e) => e.stopPropagation()}>
            <View style={ms.handle} />
            <LinearGradient colors={['#7C3AED', '#3B82F6']} style={ms.iconCircle}>
              <MaterialCommunityIcons name="home-heart" size={28} color="#FFF" />
            </LinearGradient>
            <Text style={ms.title}>Tạo nhóm gia đình</Text>
            <Text style={ms.subtitle}>Tạo nhóm để theo dõi chi tiêu chung cùng gia đình</Text>
            <TextInput
              style={[ms.input, !!error && { borderColor: Colors.error }]}
              placeholder="VD: Gia đình Nguyễn, Nhóm chi tiêu..."
              placeholderTextColor={Colors.text.hint}
              value={name}
              onChangeText={(t) => { setName(t); setError(''); }}
              autoFocus
              returnKeyType="done"
              onSubmitEditing={handleSubmit}
            />
            {!!error && <Text style={ms.error}>{error}</Text>}
            <View style={ms.btnRow}>
              <TouchableOpacity
                style={ms.cancelBtn}
                onPress={handleClose}
                disabled={loading}
              >
                <Text style={ms.cancelText}>Hủy</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={ms.submitBtn}
                onPress={handleSubmit}
                disabled={loading}
              >
                <LinearGradient colors={['#7C3AED', '#3B82F6']} style={ms.submitGrad}>
                  {loading
                    ? <ActivityIndicator size="small" color="#FFF" />
                    : <Text style={ms.submitText}>Tạo nhóm</Text>
                  }
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </Pressable>
        </KeyboardAvoidingView>
      </Pressable>
    </Modal>
  );
};

// ─── Join Family Modal ────────────────────────────────────────
const JoinFamilyModal = ({
  visible,
  onClose,
  onSubmit,
}: {
  visible: boolean;
  onClose: () => void;
  onSubmit: (code: string) => Promise<void>;
}) => {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);

  const handleClose = () => { setCode(''); setError(''); onClose(); };

  const handleSubmit = async () => {
    if (!code.trim()) { setError('Nhập mã mời'); return; }
    setError('');
    setLoading(true);
    try {
      await onSubmit(code.trim().toUpperCase());
      setCode('');
      onClose();
      setTimeout(() => setShowSuccess(true), 350);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
        <Pressable style={ms.backdrop} onPress={handleClose}>
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={{ flex: 1, justifyContent: 'flex-end' }}
          >
            <Pressable style={ms.sheet} onPress={(e) => e.stopPropagation()}>
              <View style={ms.handle} />
              <LinearGradient colors={['#059669', '#06B6D4']} style={ms.iconCircle}>
                <MaterialCommunityIcons name="key-variant" size={28} color="#FFF" />
              </LinearGradient>
              <Text style={ms.title}>Tham gia nhóm</Text>
              <Text style={ms.subtitle}>Nhập mã mời 6 ký tự từ chủ nhóm</Text>
              <TextInput
                style={[ms.input, ms.codeInput, !!error && { borderColor: Colors.error }]}
                placeholder="VD: XKTP92"
                placeholderTextColor={Colors.text.hint}
                value={code}
                onChangeText={(t) => { setCode(t.toUpperCase()); setError(''); }}
                autoCapitalize="characters"
                maxLength={6}
                autoFocus
                returnKeyType="done"
                onSubmitEditing={handleSubmit}
              />
              <View style={ms.codeHint}>
                <MaterialCommunityIcons name="information-outline" size={13} color={Colors.brand.blue} />
                <Text style={ms.codeHintText}>Mã mời gồm 6 ký tự chữ hoa và số</Text>
              </View>
              {!!error && <Text style={ms.error}>{error}</Text>}
              <View style={ms.btnRow}>
                <TouchableOpacity style={ms.cancelBtn} onPress={handleClose} disabled={loading}>
                  <Text style={ms.cancelText}>Hủy</Text>
                </TouchableOpacity>
                <TouchableOpacity style={ms.submitBtn} onPress={handleSubmit} disabled={loading}>
                  <LinearGradient colors={['#059669', '#06B6D4']} style={ms.submitGrad}>
                    {loading
                      ? <ActivityIndicator size="small" color="#FFF" />
                      : <Text style={ms.submitText}>Gửi yêu cầu</Text>
                    }
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </Pressable>
          </KeyboardAvoidingView>
        </Pressable>
      </Modal>

      {/* Success alert */}
      <CustomAlertModal
        visible={showSuccess}
        mode="notify"
        title="Đã gửi yêu cầu ✅"
        message="Chủ nhóm sẽ xét duyệt yêu cầu của bạn sớm. Bạn sẽ được thông báo khi được chấp nhận."
        tone="success"
        confirmText="Đã hiểu"
        onConfirm={() => setShowSuccess(false)}
        onCancel={() => setShowSuccess(false)}
      />
    </>
  );
};

// ─── Family Row ───────────────────────────────────────────────
const FamilyRow = ({
  family,
  isPending,
  onPress,
}: {
  family: Family;
  isPending: boolean;
  onPress: () => void;
}) => {
  const gradient = pickGradient(family.id);
  const initial = family.name.charAt(0).toUpperCase();

  return (
    <TouchableOpacity
      style={[ls.rowItem, isPending && { opacity: 0.7 }]}
      onPress={isPending ? undefined : onPress}
      activeOpacity={isPending ? 1 : 0.7}
    >
      <LinearGradient
        colors={isPending ? ['#94A3B8', '#CBD5E1'] : gradient}
        style={ls.avatar}
      >
        <Text style={ls.avatarText}>{initial}</Text>
      </LinearGradient>
      <View style={ls.rowInfo}>
        <Text style={ls.rowName} numberOfLines={1}>{family.name}</Text>
        <Text style={ls.rowSub} numberOfLines={1}>
          {isPending ? '⏳ Đang chờ chủ nhóm duyệt...' : `Chủ nhóm: ${family.ownerName}`}
        </Text>
      </View>
      {!isPending && (
        <MaterialCommunityIcons name="chevron-right" size={20} color={Colors.text.hint} />
      )}
      {isPending && (
        <View style={ls.pendingChip}>
          <Text style={ls.pendingChipText}>Chờ duyệt</Text>
        </View>
      )}
    </TouchableOpacity>
  );
};

// ─── Empty State ──────────────────────────────────────────────
const EmptyState = ({
  onCreate,
  onJoin,
}: {
  onCreate: () => void;
  onJoin: () => void;
}) => (
  <View style={ls.emptyWrap}>
    <LinearGradient colors={['#7C3AED', '#3B82F6']} style={ls.emptyIcon}>
      <MaterialCommunityIcons name="home-group" size={52} color="#FFF" />
    </LinearGradient>
    <Text style={ls.emptyTitle}>Chưa có nhóm nào</Text>
    <Text style={ls.emptyDesc}>
      Tạo nhóm gia đình để theo dõi và chia sẻ chi tiêu cùng nhau dễ dàng hơn.
    </Text>
    <TouchableOpacity style={ls.emptyCreateBtn} onPress={onCreate}>
      <LinearGradient colors={['#7C3AED', '#3B82F6']} style={ls.emptyBtnGrad}>
        <MaterialCommunityIcons name="plus-circle" size={18} color="#FFF" />
        <Text style={ls.emptyBtnText}>Tạo nhóm đầu tiên</Text>
      </LinearGradient>
    </TouchableOpacity>
    <TouchableOpacity style={ls.emptyJoinBtn} onPress={onJoin}>
      <MaterialCommunityIcons name="key-variant" size={18} color={Colors.income} />
      <Text style={ls.emptyJoinText}>Tham gia bằng mã mời</Text>
    </TouchableOpacity>
  </View>
);

// ─── FamilyListScreen ─────────────────────────────────────────
export const FamilyListScreen: React.FC = () => {
  const navigation = useNavigation<NavType>();
  const { user } = useAuthStore();
  const { createFamily, joinFamily } = useFamilyStore();
  const { families, loading, refresh } = useFamilies(user?.id);

  const [showCreate, setShowCreate] = useState(false);
  const [showJoin, setShowJoin] = useState(false);
  const [showFab, setShowFab] = useState(false);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');

  const activeGroups = families
    .filter((f) => f.myStatus === 'active')
    .filter((f) => f.family.name.toLowerCase().includes(searchQuery.toLowerCase()));

  const pendingGroups = families
    .filter((f) => f.myStatus === 'pending')
    .filter((f) => f.family.name.toLowerCase().includes(searchQuery.toLowerCase()));

  const sections = [
    ...(activeGroups.length > 0
      ? [{ title: 'Nhóm của tôi', data: activeGroups }]
      : []),
    ...(pendingGroups.length > 0
      ? [{ title: 'Đang chờ duyệt', data: pendingGroups }]
      : []),
  ];

  const handleCreate = async (name: string) => {
    if (!user) return;
    await createFamily(name, user.id, user.name);
    refresh();
  };

  const handleJoin = async (code: string) => {
    if (!user) return;
    await joinFamily(code, user.id, user.name);
    refresh();
  };

  return (
    <SafeAreaView style={ls.container} edges={['bottom']}>
      <CreateFamilyModal
        visible={showCreate}
        onClose={() => setShowCreate(false)}
        onSubmit={handleCreate}
      />
      <JoinFamilyModal
        visible={showJoin}
        onClose={() => setShowJoin(false)}
        onSubmit={handleJoin}
      />

      {loading ? (
        <View style={ls.loadWrap}>
          <ActivityIndicator size="large" color={Colors.brand.purple} />
          <Text style={ls.loadText}>Đang tải nhóm...</Text>
        </View>
      ) : families.length === 0 ? (
        <EmptyState
          onCreate={() => setShowCreate(true)}
          onJoin={() => setShowJoin(true)}
        />
      ) : (
        <>
          {/* Search Bar */}
          <View style={ls.searchArea}>
            <View style={ls.searchBox}>
              <MaterialCommunityIcons name="magnify" size={20} color={Colors.text.hint} />
              <TextInput
                style={ls.searchInput}
                placeholder="Tìm tên nhóm gia đình..."
                placeholderTextColor={Colors.text.hint}
                value={searchQuery}
                onChangeText={setSearchQuery}
                clearButtonMode="while-editing"
              />
            </View>
          </View>

          {sections.length === 0 ? (
            <View style={ls.noResult}>
              <MaterialCommunityIcons name="text-search" size={48} color={Colors.border.default} />
              <Text style={ls.noResultText}>Không tìm thấy nhóm "{searchQuery}"</Text>
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Text style={ls.clearSearch}>Xóa tìm kiếm</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <SectionList
              sections={sections}
              keyExtractor={(item) => item.family.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 160 }}
              stickySectionHeadersEnabled={false}
              refreshControl={
                <RefreshControl
                  refreshing={loading}
                  onRefresh={refresh}
                  tintColor={Colors.brand.purple}
                />
              }
              renderSectionHeader={({ section }) => (
                <View style={ls.sectionHeader}>
                  <Text style={ls.sectionTitle}>{section.title}</Text>
                  <Text style={ls.sectionCount}>{section.data.length}</Text>
                </View>
              )}
              renderItem={({ item }) => (
                <FamilyRow
                  family={item.family}
                  isPending={item.myStatus === 'pending'}
                  onPress={() =>
                    navigation.navigate('FamilyDetail', {
                      familyId: item.family.id,
                      familyName: item.family.name,
                    })
                  }
                />
              )}
            />
          )}
        </>
      )}

      {/* FAB */}
      {families.length > 0 && (
        <View style={ls.fabArea}>
          {showFab && (
            <>
              <TouchableOpacity
                style={ls.fabOption}
                onPress={() => { setShowFab(false); setShowCreate(true); }}
              >
                <LinearGradient colors={['#7C3AED', '#3B82F6']} style={ls.fabOptionIcon}>
                  <MaterialCommunityIcons name="plus" size={18} color="#FFF" />
                </LinearGradient>
                <Text style={ls.fabOptionText}>Tạo nhóm mới</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={ls.fabOption}
                onPress={() => { setShowFab(false); setShowJoin(true); }}
              >
                <LinearGradient colors={['#059669', '#06B6D4']} style={ls.fabOptionIcon}>
                  <MaterialCommunityIcons name="key-variant" size={18} color="#FFF" />
                </LinearGradient>
                <Text style={ls.fabOptionText}>Tham gia bằng mã</Text>
              </TouchableOpacity>
              <Pressable style={ls.fabOverlay} onPress={() => setShowFab(false)} />
            </>
          )}
          <TouchableOpacity onPress={() => setShowFab((v) => !v)} activeOpacity={0.85}>
            <LinearGradient colors={[Colors.brand.purple, Colors.brand.blue]} style={ls.fab}>
              <MaterialCommunityIcons
                name={showFab ? 'close' : 'pencil'}
                size={26}
                color="#FFF"
              />
            </LinearGradient>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
};

// ─── Styles ───────────────────────────────────────────────────
const ls = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg.primary },

  loadWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadText: { fontSize: 14, color: Colors.text.secondary },

  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingTop: 20,
    paddingBottom: 8,
  },
  sectionTitle: {
    fontSize: 11,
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

  rowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    backgroundColor: '#FFF',
    gap: 12,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  avatarText: { color: '#FFF', fontSize: 22, fontWeight: '800' },
  rowInfo: { flex: 1 },
  rowName: { fontSize: 15, fontWeight: '600', color: Colors.text.primary },
  rowSub: { fontSize: 12, color: Colors.text.secondary, marginTop: 3 },
  pendingChip: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  pendingChipText: { fontSize: 10, fontWeight: '700', color: '#92400E' },

  // Empty
  emptyWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  emptyIcon: {
    width: 100,
    height: 100,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  emptyTitle: { ...Typography.h3, color: Colors.text.primary, marginBottom: 10 },
  emptyDesc: { fontSize: 14, color: Colors.text.secondary, textAlign: 'center', lineHeight: 22, marginBottom: 32 },
  emptyCreateBtn: { width: '100%', borderRadius: BorderRadius.full, overflow: 'hidden', marginBottom: 12 },
  emptyBtnGrad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14 },
  emptyBtnText: { color: '#FFF', fontWeight: '700', fontSize: 15 },
  emptyJoinBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 28,
    paddingVertical: 13,
    borderRadius: BorderRadius.full,
    borderWidth: 1.5,
    borderColor: `${Colors.income}50`,
    backgroundColor: `${Colors.income}10`,
    width: '100%',
    justifyContent: 'center',
  },
  emptyJoinText: { color: Colors.income, fontWeight: '700', fontSize: 15 },

  // FAB
  fabArea: { position: 'absolute', right: 20, bottom: 80, alignItems: 'flex-end', gap: 10 },
  fabOverlay: { ...StyleSheet.absoluteFillObject, zIndex: -1 },
  fabOption: {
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
  fabOptionIcon: { width: 32, height: 32, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  fabOptionText: { fontSize: 14, fontWeight: '600', color: Colors.text.primary },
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

  // Search
  searchArea: {
    paddingHorizontal: Spacing.md,
    paddingTop: 12,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bg.secondary,
    borderRadius: BorderRadius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: Colors.text.primary,
    padding: 0,
  },
  noResult: {
    paddingTop: 80,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noResultText: {
    marginTop: 16,
    fontSize: 14,
    color: Colors.text.secondary,
    marginBottom: 12,
  },
  clearSearch: {
    color: Colors.brand.blue,
    fontWeight: '700',
    fontSize: 14,
  },
});

const ms = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)' },
  sheet: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 24,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    alignItems: 'center',
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.bg.tertiary,
    marginBottom: 20,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: { ...Typography.h3, color: Colors.text.primary, marginBottom: 6 },
  subtitle: { fontSize: 13, color: Colors.text.secondary, textAlign: 'center', marginBottom: 20 },
  input: {
    width: '100%',
    backgroundColor: Colors.bg.secondary,
    borderRadius: BorderRadius.md,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: Colors.text.primary,
    borderWidth: 1.5,
    borderColor: Colors.border.default,
    marginBottom: 8,
  },
  codeInput: {
    textAlign: 'center',
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: 8,
  },
  codeHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 8,
  },
  codeHintText: { fontSize: 12, color: Colors.brand.blue },
  error: { color: Colors.error, fontSize: 12, marginBottom: 8 },
  btnRow: { flexDirection: 'row', gap: 10, width: '100%', marginTop: 4 },
  cancelBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.bg.secondary,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  cancelText: { fontWeight: '600', color: Colors.text.secondary },
  submitBtn: { flex: 2, borderRadius: BorderRadius.md, overflow: 'hidden' },
  submitGrad: { paddingVertical: 13, alignItems: 'center' },
  submitText: { color: '#FFF', fontWeight: '700', fontSize: 15 },
});

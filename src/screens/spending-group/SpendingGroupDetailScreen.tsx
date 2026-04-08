import { MaterialCommunityIcons } from '@expo/vector-icons';
import { RouteProp, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Modal,
  Platform,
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
import { useAuthStore } from '../../store/authStore';
import { useSpendingGroupStore } from '../../store/spendingGroupStore';

import {
  SpendingGroupMembers,
  SpendingGroupOverview,
  SpendingGroupStatsView,
  SpendingGroupWallets,
} from './SpendingGroupComponents';

type RouteType = RouteProp<RootStackParamList, 'SpendingGroupDetail'>;
type NavType = NativeStackNavigationProp<RootStackParamList, 'SpendingGroupDetail'>;
type TabType = 'overview' | 'members' | 'wallets' | 'stats';

const { width } = Dimensions.get('window');

// ============================================================
// UTILS & CONSTANTS
// ============================================================
const GROUP_GRADIENTS: [string, string, string][] = [
  ['#7C3AED', '#8B5CF6', '#3B82F6'],
  ['#BE185D', '#EC4899', '#F97316'],
  ['#065F46', '#10B981', '#06B6D4'],
  ['#1D4ED8', '#3B82F6', '#06B6D4'],
];

const getGroupGradient = (groupId: string): [string, string, string] => {
  const hash = groupId.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
  return GROUP_GRADIENTS[hash % GROUP_GRADIENTS.length];
};

const TABS: { key: TabType; label: string; icon: keyof typeof MaterialCommunityIcons.glyphMap }[] = [
  { key: 'overview', label: 'Tổng quan', icon: 'view-dashboard-outline' },
  { key: 'members', label: 'Thành viên', icon: 'account-group-outline' },
  { key: 'wallets', label: 'Ví nhóm', icon: 'wallet-outline' },
  { key: 'stats', label: 'Báo cáo', icon: 'chart-bar' },
];

// ============================================================
// MODAL 1: QUICK WALLET (Tạo ví)
// ============================================================
const QuickWalletModal = ({ visible, onClose, onSubmit }: any) => {
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!name.trim()) return;
    setLoading(true);
    try {
      await onSubmit(name.trim());
      setName('');
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <Pressable style={ms.backdrop} onPress={onClose}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end' }}>
          <Pressable style={ms.sheet} onPress={e => e.stopPropagation()}>
            <View style={ms.dragHandle} />
            <Text style={ms.title}>Tạo quỹ chung</Text>
            <TextInput
              style={ms.input}
              placeholder="Tên ví mới..."
              value={name}
              onChangeText={setName}
              autoFocus
            />
            <TouchableOpacity style={ms.submitBtn} onPress={handleSubmit} disabled={loading}>
              <LinearGradient colors={['#8B5CF6', '#3B82F6']} style={ms.submitGrad}>
                {loading ? <ActivityIndicator color="#FFF" /> : <Text style={ms.submitText}>Xác nhận</Text>}
              </LinearGradient>
            </TouchableOpacity>
          </Pressable>
        </KeyboardAvoidingView>
      </Pressable>
    </Modal>
  );
};

// ============================================================
// MODAL 2: GROUP OPTIONS (Rời nhóm, Chia sẻ...)
// ============================================================
const GroupOptionsModal = ({ visible, onClose, isAdmin, groupName }: any) => {
  const options = [
    { id: 'edit', label: 'Chỉnh sửa nhóm', icon: 'pencil-outline', color: '#8B5CF6', show: isAdmin },
    { id: 'share', label: 'Chia sẻ nhóm', icon: 'share-variant-outline', color: '#3B82F6', show: true },
    { id: 'leave', label: 'Rời khỏi nhóm', icon: 'logout', color: '#EF4444', show: true, destructive: true },
  ];

  return (
    <Modal visible={visible} transparent animationType="fade">
      <Pressable style={ms.backdrop} onPress={onClose}>
        <View style={ms.bottomContainer}>
          <Pressable style={ms.optionsSheet} onPress={e => e.stopPropagation()}>
            <View style={ms.sheetHeader}>
              <View style={ms.dragHandle} />
              <TouchableOpacity style={ms.closeIcon} onPress={onClose}>
                <MaterialCommunityIcons name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>
            <Text style={ms.sheetTitle}>{groupName}</Text>
            {options.filter(o => o.show).map(opt => (
              <TouchableOpacity key={opt.id} style={ms.optionItem} onPress={onClose}>
                <View style={[ms.optionIconBox, { backgroundColor: `${opt.color}15` }]}>
                  <MaterialCommunityIcons name={opt.icon as any} size={22} color={opt.color} />
                </View>
                <Text style={[ms.optionText, opt.destructive && { color: '#EF4444' }]}>{opt.label}</Text>
                <MaterialCommunityIcons name="chevron-right" size={20} color="#CBD5E1" />
              </TouchableOpacity>
            ))}
          </Pressable>
        </View>
      </Pressable>
    </Modal>
  );
};

// ============================================================
// MAIN COMPONENT
// ============================================================
export const SpendingGroupDetailScreen: React.FC = () => {
  const route = useRoute<RouteType>();
  const { groupId } = route.params;

  const { user } = useAuthStore();
  const { activeSpendingGroupId, switchSpendingGroup, getActiveSpendingGroup, sharedWallets, createSharedWallet } = useSpendingGroupStore();

  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [showWalletModal, setShowWalletModal] = useState(false);
  const [showOptionsModal, setShowOptionsModal] = useState(false);

  const tabAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (groupId && activeSpendingGroupId !== groupId) switchSpendingGroup(groupId);
  }, [groupId]);

  useEffect(() => {
    const idx = TABS.findIndex(t => t.key === activeTab);
    Animated.spring(tabAnim, { toValue: idx, useNativeDriver: false, tension: 50, friction: 10 }).start();
  }, [activeTab]);

  const spendingGroup = getActiveSpendingGroup();
  const isAdmin = spendingGroup?.members.find(m => m.userId === user?.id)?.role === 'admin';
  const gradient = getGroupGradient(groupId);

  if (!spendingGroup) return <View style={ds.loading}><ActivityIndicator size="large" color="#8B5CF6" /></View>;

  return (
    <SafeAreaView style={ds.container} edges={['bottom']}>
      <QuickWalletModal visible={showWalletModal} onClose={() => setShowWalletModal(false)} onSubmit={async (name: string) => {
        await createSharedWallet({ name, type: 'cash', initialBalance: 0, createdBy: user!.id });
      }} />

      <GroupOptionsModal visible={showOptionsModal} onClose={() => setShowOptionsModal(false)} isAdmin={isAdmin} groupName={spendingGroup.name} />

      {/* HERO SECTION */}
      <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={ds.hero}>
        <View style={ds.heroAvatar}><Text style={ds.avatarText}>{spendingGroup.name.charAt(0).toUpperCase()}</Text></View>
        <View style={{ flex: 1 }}>
          <Text style={ds.heroTitle}>{spendingGroup.name}</Text>
          <Text style={ds.heroSub}>{spendingGroup.members.length} thành viên • {sharedWallets.length} ví</Text>
        </View>
        <TouchableOpacity style={ds.moreBtn} onPress={() => setShowOptionsModal(true)}>
          <MaterialCommunityIcons name="dots-vertical" size={24} color="#FFF" />
        </TouchableOpacity>
      </LinearGradient>

      {/* TAB BAR */}
      <View style={ds.tabBar}>
        {TABS.map((tab) => {
          const focused = activeTab === tab.key;
          return (
            <TouchableOpacity key={tab.key} style={ds.tabItem} onPress={() => setActiveTab(tab.key)}>
              <MaterialCommunityIcons name={tab.icon} size={20} color={focused ? '#8B5CF6' : '#94A3B8'} />
              <Text style={[ds.tabLabel, focused && { color: '#8B5CF6' }]}>{tab.label}</Text>
            </TouchableOpacity>
          );
        })}
        <Animated.View style={[ds.indicator, {
          left: tabAnim.interpolate({ inputRange: [0, 1, 2, 3], outputRange: ['0%', '25%', '50%', '75%'] })
        }]} />
      </View>

      {/* CONTENT */}
      <ScrollView contentContainerStyle={ds.content} showsVerticalScrollIndicator={false}>
        {activeTab === 'overview' && <SpendingGroupOverview />}
        {activeTab === 'members' && <SpendingGroupMembers isAdmin={isAdmin} />}
        {activeTab === 'wallets' && <SpendingGroupWallets isAdmin={isAdmin} />}
        {activeTab === 'stats' && <SpendingGroupStatsView />}
      </ScrollView>

      {/* FAB */}
      {isAdmin && activeTab === 'wallets' && (
        <TouchableOpacity style={ds.fab} onPress={() => setShowWalletModal(true)}>
          <LinearGradient colors={['#8B5CF6', '#3B82F6']} style={ds.fabGrad}>
            <MaterialCommunityIcons name="plus" size={30} color="#FFF" />
          </LinearGradient>
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
};

// ============================================================
// STYLES
// ============================================================
const ds = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  hero: { flexDirection: 'row', alignItems: 'center', padding: 20, gap: 15 },
  heroAvatar: { width: 50, height: 50, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)' },
  avatarText: { color: '#FFF', fontSize: 22, fontWeight: '800' },
  heroTitle: { color: '#FFF', fontSize: 18, fontWeight: '800' },
  heroSub: { color: 'rgba(255,255,255,0.7)', fontSize: 12 },
  moreBtn: { padding: 8 },
  tabBar: { flexDirection: 'row', backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  tabItem: { flex: 1, paddingVertical: 12, alignItems: 'center', gap: 4 },
  tabLabel: { fontSize: 10, fontWeight: '600', color: '#94A3B8' },
  indicator: { position: 'absolute', bottom: 0, width: '25%', height: 3, backgroundColor: '#8B5CF6', borderTopLeftRadius: 3, borderTopRightRadius: 3 },
  content: { padding: 16, paddingBottom: 100 },
  fab: { position: 'absolute', bottom: 30, right: 20, shadowColor: '#8B5CF6', shadowOpacity: 0.4, shadowRadius: 10, elevation: 5 },
  fabGrad: { width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center' },
});

const ms = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.5)' },
  sheet: { backgroundColor: '#FFF', borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 25, alignItems: 'center' },
  bottomContainer: { flex: 1, justifyContent: 'flex-end' },
  optionsSheet: { backgroundColor: '#FFF', borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: 20, paddingBottom: 40 },
  sheetHeader: { alignItems: 'center', marginBottom: 15 },
  dragHandle: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#E2E8F0', marginBottom: 10 },
  closeIcon: { position: 'absolute', right: 0, top: -5, padding: 10 },
  sheetTitle: { fontSize: 18, fontWeight: '800', textAlign: 'center', marginBottom: 20, color: '#1E293B' },
  optionItem: { flexDirection: 'row', alignItems: 'center', padding: 15, backgroundColor: '#F8FAFC', borderRadius: 20, marginBottom: 10 },
  optionIconBox: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  optionText: { flex: 1, fontSize: 15, fontWeight: '600', color: '#334155' },
  title: { fontSize: 20, fontWeight: '800', marginBottom: 20 },
  input: { width: '100%', backgroundColor: '#F1F5F9', borderRadius: 15, padding: 15, marginBottom: 20 },
  submitBtn: { width: '100%', borderRadius: 15, overflow: 'hidden' },
  submitGrad: { padding: 15, alignItems: 'center' },
  submitText: { color: '#FFF', fontWeight: '700' },
});
import { Ionicons } from '@expo/vector-icons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { CustomAlertModal } from '../components/CustomAlertModal';
import { WALLET_TYPE_OPTIONS, WalletFormModal, WalletFormState } from '../components/WalletFormModal';
import { BorderRadius, Colors, Spacing, Typography } from '../constants/colors';
import { useWallets } from '../hooks/useWallets';
import { Wallet } from '../types';
import { formatCurrencyFull, parseAmount } from '../utils/formatters';

type AlertState = {
  visible: boolean;
  mode: 'notify' | 'confirm';
  title: string;
  message: string;
  tone: 'info' | 'warning' | 'error' | 'success';
  confirmText: string;
  cancelText: string;
  onConfirm?: () => void;
  onCancel?: () => void;
};

const INITIAL_FORM: WalletFormState = {
  name: '',
  type: 'cash',
  balance: '',
  color: Colors.brand.purple,
};

export const WalletManagementScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { wallets, createWallet, editWallet, removeWallet, isLoading } = useWallets();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<WalletFormState>(INITIAL_FORM);
  const [selectedWalletId, setSelectedWalletId] = useState<string | null>(null);
  const [alertState, setAlertState] = useState<AlertState>({
    visible: false,
    mode: 'notify',
    title: '',
    message: '',
    tone: 'info',
    confirmText: 'Đóng',
    cancelText: 'Hủy',
  });

  const totalBalance = useMemo(() => wallets.reduce((sum, wallet) => sum + wallet.balance, 0), [wallets]);
  const positiveWalletCount = useMemo(() => wallets.filter((wallet) => wallet.balance > 0).length, [wallets]);
  const negativeWalletCount = useMemo(() => wallets.filter((wallet) => wallet.balance < 0).length, [wallets]);
  const topWallet = useMemo(() => {
    if (wallets.length === 0) return null;
    return wallets.reduce((max, wallet) => (wallet.balance > max.balance ? wallet : max));
  }, [wallets]);
  const listBottomPadding = insets.bottom + 120;

  const closeAlert = () => {
    setAlertState((prev) => ({
      ...prev,
      visible: false,
      onConfirm: undefined,
      onCancel: undefined,
    }));
  };

  const showNotify = (payload: {
    title: string;
    message: string;
    tone?: 'info' | 'warning' | 'error' | 'success';
    confirmText?: string;
  }) => {
    setAlertState({
      visible: true,
      mode: 'notify',
      title: payload.title,
      message: payload.message,
      tone: payload.tone ?? 'info',
      confirmText: payload.confirmText ?? 'Đã hiểu',
      cancelText: 'Hủy',
      onConfirm: closeAlert,
      onCancel: closeAlert,
    });
  };

  const showConfirm = (payload: {
    title: string;
    message: string;
    tone?: 'info' | 'warning' | 'error' | 'success';
    confirmText?: string;
    cancelText?: string;
    onConfirm: () => void;
  }) => {
    setAlertState({
      visible: true,
      mode: 'confirm',
      title: payload.title,
      message: payload.message,
      tone: payload.tone ?? 'warning',
      confirmText: payload.confirmText ?? 'Đồng ý',
      cancelText: payload.cancelText ?? 'Hủy',
      onConfirm: () => {
        closeAlert();
        payload.onConfirm();
      },
      onCancel: closeAlert,
    });
  };

  const openCreate = () => {
    setForm(INITIAL_FORM);
    setShowForm(true);
  };

  const handleWalletLongPress = (walletId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedWalletId(selectedWalletId === walletId ? null : walletId);
  };

  const openEdit = (wallet: Wallet) => {
    setForm({
      id: wallet.id,
      name: wallet.name,
      type: wallet.type,
      balance: String(wallet.balance),
      color: wallet.color || Colors.brand.purple,
    });
    setShowForm(true);
  };

  const handleSave = async () => {
    const amount = parseAmount(form.balance || '0');
    if (!form.name.trim()) {
      showNotify({
        title: 'Thiếu thông tin',
        message: 'Vui lòng nhập tên ví',
        tone: 'warning',
      });
      return;
    }

    try {
      if (form.id) {
        await editWallet(form.id, {
          name: form.name.trim(),
          type: form.type,
          balance: amount,
          color: form.color,
        });
      } else {
        await createWallet({
          name: form.name.trim(),
          type: form.type,
          balance: amount,
          color: form.color,
          icon: WALLET_TYPE_OPTIONS.find((x) => x.value === form.type)?.icon || 'wallet',
        });
      }
      setShowForm(false);
      setForm(INITIAL_FORM);
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Không thể lưu ví';
      showNotify({
        title: 'Có lỗi',
        message,
        tone: 'error',
      });
    }
  };

  const handleDelete = (wallet: Wallet) => {
    showConfirm({
      title: 'Xóa ví',
      message: `Bạn có chắc muốn xóa ví "${wallet.name}"?`,
      tone: 'error',
      confirmText: 'Xóa',
      cancelText: 'Hủy',
      onConfirm: async () => {
        try {
          await removeWallet(wallet.id);
        } catch (e) {
          const message = e instanceof Error ? e.message : 'Không thể xóa ví';
          showNotify({
            title: 'Có lỗi',
            message,
            tone: 'error',
          });
        }
      },
    });
  };

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.safe}>
      <LinearGradient
        colors={Colors.brand.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.heroCard}
      >
        <View style={styles.heroTopRow}>
          <Text style={styles.heroLabel}>Tổng tài sản cá nhân</Text>
          <View style={styles.heroCountBadge}>
            <MaterialCommunityIcons name="wallet-outline" size={12} color="#fff" />
            <Text style={styles.heroCountText}>{wallets.length} ví</Text>
          </View>
        </View>

        <Text style={styles.heroAmount}>{formatCurrencyFull(totalBalance)}</Text>

        <View style={styles.heroStatRow}>
          <View style={styles.heroStatChip}>
            <Ionicons name="trending-up" size={12} color={Colors.income} />
            <Text style={styles.heroStatText}>Dương: {positiveWalletCount}</Text>
          </View>
          <View style={styles.heroStatChip}>
            <Ionicons name="trending-down" size={12} color={Colors.expense} />
            <Text style={styles.heroStatText}>Âm: {negativeWalletCount}</Text>
          </View>
        </View>

        {topWallet && (
          <View style={styles.topWalletRow}>
            <Text style={styles.topWalletLabel}>Ví nổi bật</Text>
            <Text style={styles.topWalletValue}>{topWallet.name}</Text>
          </View>
        )}
      </LinearGradient>

      <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionTitle}>Danh sách ví</Text>
          <Text style={styles.sectionHint}>Nhấn sửa hoặc xóa để quản lý nhanh</Text>
          <Text style={styles.sectionHintInteractive}>Nhấn giữ để sửa hoặc xóa</Text>
        </View>
        <TouchableOpacity
          style={[styles.addBtnSmallWrap, isLoading && styles.addBtnDisabled]}
          onPress={openCreate}
          disabled={isLoading}
          activeOpacity={0.9}
        >
          <LinearGradient
            colors={Colors.brand.addButtonGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.addBtnSmall}
          >
            <MaterialCommunityIcons name="plus" size={18} color="#fff" />
          </LinearGradient>
        </TouchableOpacity>
      </View>

      <View style={styles.listWrapper}>
        <FlatList
        data={wallets}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.listContent, { paddingBottom: listBottomPadding }]}
        ListEmptyComponent={
          isLoading ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator size="small" color={Colors.brand.purple} />
            </View>
          ) : (
            <View style={styles.emptyWrap}>
              <View style={styles.emptyIconWrap}>
                <MaterialCommunityIcons name="wallet-plus-outline" size={28} color={Colors.brand.purple} />
              </View>
              <Text style={styles.emptyTitle}>Bạn chưa có ví nào</Text>
              <Text style={styles.emptyText}>Tạo ví đầu tiên để bắt đầu theo dõi tài sản cá nhân.</Text>
            </View>
          )
        }
        renderItem={({ item }) => {
          const isSelected = selectedWalletId === item.id;
          return (
            <TouchableOpacity
              style={[styles.walletItem, isSelected && styles.walletItemSelected]}
              onLongPress={() => handleWalletLongPress(item.id)}
              delayLongPress={300}
              activeOpacity={0.7}
            >
              <View style={[styles.walletIcon, { backgroundColor: `${item.color || Colors.brand.purple}20` }]}>
                <MaterialCommunityIcons
                  name={WALLET_TYPE_OPTIONS.find((x) => x.value === item.type)?.icon || 'wallet'}
                  size={20}
                  color={item.color || Colors.brand.purple}
                />
              </View>
              <View style={styles.walletInfo}>
                <View style={styles.walletNameRow}>
                  <Text style={styles.walletName}>{item.name}</Text>
                  <Text style={[styles.walletTypePill, { color: item.color || Colors.brand.purple }]}>
                    {WALLET_TYPE_OPTIONS.find((x) => x.value === item.type)?.label || 'Ví'}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.walletBalance,
                    {
                      color:
                        item.balance < 0
                          ? Colors.expense
                          : item.balance > 0
                            ? Colors.income
                            : Colors.text.secondary,
                    },
                  ]}
                >
                  {formatCurrencyFull(item.balance)}
                </Text>
              </View>
              {isSelected && (
                <>
                  <TouchableOpacity onPress={() => openEdit(item)} style={styles.actionBtn}>
                    <MaterialCommunityIcons name="pencil-outline" size={18} color={Colors.brand.blue} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleDelete(item)} style={styles.actionBtn}>
                    <MaterialCommunityIcons name="trash-can-outline" size={18} color={Colors.error} />
                  </TouchableOpacity>
                </>
              )}
            </TouchableOpacity>
          );
        }}
      />
      </View>

      <WalletFormModal
        visible={showForm}
        form={form}
        onChange={setForm}
        onClose={() => setShowForm(false)}
        onSave={handleSave}
      />

      <CustomAlertModal
        visible={alertState.visible}
        mode={alertState.mode}
        title={alertState.title}
        message={alertState.message}
        tone={alertState.tone}
        confirmText={alertState.confirmText}
        cancelText={alertState.cancelText}
        onConfirm={alertState.onConfirm}
        onCancel={alertState.onCancel}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg.primary },
  heroCard: {
    margin: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.xl,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroLabel: {
    ...Typography.small,
    color: 'rgba(255,255,255,0.85)',
    fontWeight: '600',
  },
  heroCountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: BorderRadius.full,
  },
  heroCountText: {
    ...Typography.xs,
    color: '#fff',
    fontWeight: '700',
  },
  heroAmount: {
    ...Typography.h1,
    color: '#fff',
    fontSize: 28,
    marginTop: 6,
  },
  heroStatRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  heroStatChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.92)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
  },
  heroStatText: {
    ...Typography.xs,
    color: Colors.text.primary,
    fontWeight: '700',
  },
  topWalletRow: {
    marginTop: Spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 6,
  },
  topWalletLabel: {
    ...Typography.xs,
    color: 'rgba(255,255,255,0.85)',
  },
  topWalletValue: {
    ...Typography.smallBold,
    color: '#fff',
  },
  sectionHeader: {
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    ...Typography.bodyBold,
    color: Colors.text.primary,
  },
  sectionHint: {
    ...Typography.xs,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  sectionHintInteractive: {
    ...Typography.xs,
    color: Colors.brand.blue,
    marginTop: 4,
    fontWeight: '600',
  },
  addBtnSmallWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    overflow: 'hidden',
  },
  addBtnSmall: {
    width: '100%',
    height: '100%',
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: { paddingHorizontal: Spacing.md, flexGrow: 1 },
  listWrapper: {
    flex: 1,
  },
  emptyWrap: {
    marginTop: Spacing.xl,
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
  },
  emptyIconWrap: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: `${Colors.brand.purple}15`,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  emptyTitle: {
    ...Typography.bodyBold,
    color: Colors.text.primary,
  },
  emptyText: {
    ...Typography.small,
    color: Colors.text.secondary,
    textAlign: 'center',
    marginTop: 4,
  },
  loadingWrap: { paddingVertical: Spacing.xl, alignItems: 'center' },
  walletItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bg.secondary,
    borderWidth: 1,
    borderColor: Colors.border.default,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    marginHorizontal: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  walletItemSelected: {
    backgroundColor: `${Colors.brand.blue}15`,
    borderColor: Colors.brand.blue,
    borderWidth: 2,
    shadowOpacity: 0.15,
    elevation: 5,
  },
  walletIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  walletInfo: { flex: 1, marginLeft: Spacing.sm },
  walletNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  walletName: { ...Typography.bodyBold, color: Colors.text.primary },
  walletTypePill: {
    ...Typography.xs,
    backgroundColor: Colors.bg.primary,
    borderRadius: BorderRadius.full,
    paddingHorizontal: 8,
    paddingVertical: 3,
    overflow: 'hidden',
    fontWeight: '700',
  },
  walletBalance: { ...Typography.small, color: Colors.text.secondary, marginTop: 2 },
  actionBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.bg.primary,
    marginLeft: 6,
  },
  addBtnDisabled: {
    opacity: 0.65,
  },
});

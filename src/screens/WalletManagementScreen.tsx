import { Ionicons } from '@expo/vector-icons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import dayjs from 'dayjs';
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
import { useTransactions } from '../hooks/useTransactions';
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

type ComparisonMode = 'day' | 'month' | 'year';

const INITIAL_FORM: WalletFormState = {
  name: '',
  type: 'cash',
  balance: '',
  color: Colors.brand.purple,
};

export const WalletManagementScreen: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { wallets, createWallet, editWallet, removeWallet, isLoading } = useWallets();
  const { transactions } = useTransactions();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<WalletFormState>(INITIAL_FORM);
  const [selectedWalletId, setSelectedWalletId] = useState<string | null>(null);
  const [comparisonMode, setComparisonMode] = useState<ComparisonMode>('month');
  const [periodA, setPeriodA] = useState(() => dayjs().subtract(1, 'month'));
  const [periodB, setPeriodB] = useState(() => dayjs());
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
  const today = useMemo(() => dayjs(), []);

  const periodSizeLabel = comparisonMode === 'day' ? 'ngày' : comparisonMode === 'month' ? 'tháng' : 'năm';

  const getNetByDateRange = (start: dayjs.Dayjs, end: dayjs.Dayjs) => {
    const startKey = start.format('YYYY-MM-DD');
    const endKey = end.format('YYYY-MM-DD');

    return transactions.reduce((sum, tx) => {
      if (tx.date < startKey || tx.date > endKey) return sum;
      return sum + (tx.type === 'income' ? tx.amount : -tx.amount);
    }, 0);
  };

  const getNetByMonth = (date: dayjs.Dayjs) => {
    const key = date.format('YYYY-MM');
    return transactions.reduce((sum, tx) => {
      if (tx.month !== key) return sum;
      return sum + (tx.type === 'income' ? tx.amount : -tx.amount);
    }, 0);
  };

  const getNetByYear = (date: dayjs.Dayjs) => {
    const key = date.format('YYYY');
    return transactions.reduce((sum, tx) => {
      if (tx.year !== key) return sum;
      return sum + (tx.type === 'income' ? tx.amount : -tx.amount);
    }, 0);
  };

  const comparison = useMemo(() => {
    const normalizedA = periodA.isAfter(periodB) ? periodB : periodA;
    const normalizedB = periodA.isAfter(periodB) ? periodA : periodB;

    if (comparisonMode === 'day') {
      const startA = normalizedA.startOf('day');
      const endA = normalizedA.endOf('day');
      const startB = normalizedB.startOf('day');
      const endB = normalizedB.endOf('day');
      const netA = getNetByDateRange(startA, endA);
      const netB = getNetByDateRange(startB, endB);

      return {
        labelA: normalizedA.format('DD/MM/YYYY'),
        labelB: normalizedB.format('DD/MM/YYYY'),
        netA,
        netB,
        delta: netB - netA,
      };
    }

    if (comparisonMode === 'month') {
      const netA = getNetByMonth(normalizedA);
      const netB = getNetByMonth(normalizedB);

      return {
        labelA: normalizedA.format('MM/YYYY'),
        labelB: normalizedB.format('MM/YYYY'),
        netA,
        netB,
        delta: netB - netA,
      };
    }

    const netA = getNetByYear(normalizedA);
    const netB = getNetByYear(normalizedB);

    return {
      labelA: normalizedA.format('YYYY'),
      labelB: normalizedB.format('YYYY'),
      netA,
      netB,
      delta: netB - netA,
    };
  }, [comparisonMode, periodA, periodB, transactions]);

  const movePeriod = (period: 'a' | 'b', direction: 'prev' | 'next') => {
    const current = period === 'a' ? periodA : periodB;
    const unit = comparisonMode === 'day' ? 'day' : comparisonMode;
    const candidate = direction === 'next' ? current.add(1, unit) : current.subtract(1, unit);

    if (direction === 'next' && candidate.isAfter(today, unit)) {
      return;
    }

    if (period === 'a') {
      setPeriodA(candidate);
      if (candidate.isAfter(periodB, unit)) {
        setPeriodB(candidate);
      }
    } else {
      setPeriodB(candidate);
      if (candidate.isBefore(periodA, unit)) {
        setPeriodA(candidate);
      }
    }
  };

  const canMoveNext = (period: 'a' | 'b') => {
    const current = period === 'a' ? periodA : periodB;
    const unit = comparisonMode === 'day' ? 'day' : comparisonMode;
    const candidate = current.add(1, unit);
    return !candidate.isAfter(today, unit);
  };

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
      <FlatList
        data={wallets}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.listContent, { paddingBottom: listBottomPadding }]}
        ListHeaderComponent={
          <>
            <LinearGradient
              colors={Colors.brand.gradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.heroCard}
            >
              <View pointerEvents="none" style={styles.heroGlowTop} />
              <View pointerEvents="none" style={styles.heroGlowBottom} />

              <View style={styles.heroTopRow}>
                <Text style={styles.heroLabel}>Tổng tài sản cá nhân</Text>
                <View style={styles.heroCountBadge}>
                  <MaterialCommunityIcons name="wallet-outline" size={12} color="#fff" />
                  <Text style={styles.heroCountText}>{wallets.length} ví</Text>
                </View>
              </View>

              <View style={styles.heroAccentRow}>
                <View style={styles.heroAccentDotA} />
                <View style={styles.heroAccentDotB} />
                <View style={styles.heroAccentDotC} />
              </View>

              <Text style={styles.heroSubLabel}>Tài sản ròng hiện tại</Text>
              <Text style={styles.heroAmount}>{formatCurrencyFull(totalBalance)}</Text>

              <View style={styles.heroBalanceBar}>
                <LinearGradient
                  colors={['#FFFFFF', '#BDE3FF', '#7DD3FC']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.heroBalanceFill}
                />
              </View>

              <View style={styles.heroKpiRow}>
                <View style={styles.heroKpiCard}>
                  <MaterialCommunityIcons name="wallet-outline" size={14} color={Colors.brand.blue} />
                  <Text style={styles.heroKpiValue}>{wallets.length}</Text>
                  <Text style={styles.heroKpiLabel}>Ví</Text>
                </View>
                <View style={styles.heroKpiCard}>
                  <MaterialCommunityIcons name="trending-up" size={14} color={Colors.income} />
                  <Text style={styles.heroKpiValue}>{positiveWalletCount}</Text>
                  <Text style={styles.heroKpiLabel}>Dương</Text>
                </View>
                <View style={styles.heroKpiCard}>
                  <MaterialCommunityIcons name="trending-down" size={14} color={Colors.expense} />
                  <Text style={styles.heroKpiValue}>{negativeWalletCount}</Text>
                  <Text style={styles.heroKpiLabel}>Âm</Text>
                </View>
              </View>

              <View style={styles.heroStatRow}>
                <View style={[styles.heroStatChip, styles.heroStatChipIncome]}>
                  <Ionicons name="trending-up" size={12} color={Colors.income} />
                  <Text style={styles.heroStatText}>Dương: {positiveWalletCount}</Text>
                </View>
                <View style={[styles.heroStatChip, styles.heroStatChipExpense]}>
                  <Ionicons name="trending-down" size={12} color={Colors.expense} />
                  <Text style={styles.heroStatText}>Âm: {negativeWalletCount}</Text>
                </View>
              </View>

              <View style={styles.compareCard}>
                <LinearGradient
                  colors={['#7C3AED', '#2563EB', '#14B8A6']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.compareAccentLine}
                />

                <View style={styles.compareModeContainer}>
                  {(['day', 'month', 'year'] as ComparisonMode[]).map((mode) => (
                    <TouchableOpacity
                      key={mode}
                      style={[styles.compareModeTab, comparisonMode === mode && styles.compareModeTabActive]}
                      onPress={() => setComparisonMode(mode)}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.compareModeText, comparisonMode === mode && styles.compareModeTextActive]}>
                        {mode === 'day' ? 'Ngày' : mode === 'month' ? 'Tháng' : 'Năm'}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={styles.compareHeader}>
                  <Text style={styles.compareTitle}>So sánh {periodSizeLabel}</Text>
                  <Text style={styles.compareHint}>Không được vượt quá ngày hiện tại</Text>
                </View>

                <View style={styles.periodSelector}>
                  <Text style={styles.periodLabel}>Kỳ 1</Text>
                  <View style={styles.periodControls}>
                    <TouchableOpacity style={styles.compareNavBtn} onPress={() => movePeriod('a', 'prev')} activeOpacity={0.8}>
                      <MaterialCommunityIcons name="chevron-left" size={18} color={Colors.brand.blue} />
                    </TouchableOpacity>
                    <Text style={styles.periodDateText}>{comparison.labelA}</Text>
                    <TouchableOpacity
                      style={[styles.compareNavBtn, !canMoveNext('a') && styles.compareNavBtnDisabled]}
                      onPress={() => movePeriod('a', 'next')}
                      disabled={!canMoveNext('a')}
                      activeOpacity={0.8}
                    >
                      <MaterialCommunityIcons name="chevron-right" size={18} color={canMoveNext('a') ? Colors.brand.blue : '#C7CDD6'} />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.periodSelector}>
                  <Text style={styles.periodLabel}>Kỳ 2</Text>
                  <View style={styles.periodControls}>
                    <TouchableOpacity style={styles.compareNavBtn} onPress={() => movePeriod('b', 'prev')} activeOpacity={0.8}>
                      <MaterialCommunityIcons name="chevron-left" size={18} color={Colors.brand.blue} />
                    </TouchableOpacity>
                    <Text style={styles.periodDateText}>{comparison.labelB}</Text>
                    <TouchableOpacity
                      style={[styles.compareNavBtn, !canMoveNext('b') && styles.compareNavBtnDisabled]}
                      onPress={() => movePeriod('b', 'next')}
                      disabled={!canMoveNext('b')}
                      activeOpacity={0.8}
                    >
                      <MaterialCommunityIcons name="chevron-right" size={18} color={canMoveNext('b') ? Colors.brand.blue : '#C7CDD6'} />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.compareRow}>
                  <View style={styles.compareCol}>
                    <Text style={styles.compareLabel}>{comparison.labelA}</Text>
                    <Text style={styles.compareValue}>{formatCurrencyFull(comparison.netA)}</Text>
                  </View>
                  <View style={styles.compareCol}>
                    <Text style={styles.compareLabel}>{comparison.labelB}</Text>
                    <Text style={styles.compareValue}>{formatCurrencyFull(comparison.netB)}</Text>
                  </View>
                </View>

                <Text
                  style={[
                    styles.compareDelta,
                    comparison.delta > 0 && styles.compareDeltaUp,
                    comparison.delta < 0 && styles.compareDeltaDown,
                  ]}
                >
                  {comparison.delta === 0
                    ? 'Không thay đổi'
                    : `${comparison.delta > 0 ? 'Tăng' : 'Giảm'} ${formatCurrencyFull(Math.abs(comparison.delta))}`}
                </Text>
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
          </>
        }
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
          const walletColor = item.color || Colors.brand.purple;
          const walletType = WALLET_TYPE_OPTIONS.find((x) => x.value === item.type);
          return (
            <TouchableOpacity
              style={[styles.walletRowCard, isSelected && styles.walletRowCardActive]}
              onLongPress={() => handleWalletLongPress(item.id)}
              delayLongPress={300}
              activeOpacity={0.7}
            >
              <View style={[styles.walletAccent, { backgroundColor: walletColor }]} />
              <View style={styles.walletCardContent}>
                <View style={styles.walletCardTopRow}>
                  <View style={styles.walletCardLeft}>
                    <View style={[styles.iconBox, { backgroundColor: `${walletColor}18` }]}>
                      <MaterialCommunityIcons
                        name={walletType?.icon || 'wallet'}
                        size={24}
                        color={walletColor}
                      />
                    </View>

                    <View style={styles.walletDetails}>
                      <Text style={styles.walletTitle} numberOfLines={1}>{item.name}</Text>
                      <View style={[styles.walletTypeBadge, { backgroundColor: `${walletColor}14` }]}>
                        <MaterialCommunityIcons name="shape-outline" size={10} color={walletColor} />
                        <Text style={[styles.walletTypeBadgeText, { color: walletColor }]}>
                          {walletType?.label || 'Tài khoản'}
                        </Text>
                      </View>
                    </View>
                  </View>

                  {isSelected ? (
                    <View style={styles.quickActions}>
                      <TouchableOpacity onPress={() => openEdit(item)} style={styles.circleBtn}>
                        <MaterialCommunityIcons name="pencil" size={16} color={Colors.brand.blue} />
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => handleDelete(item)} style={styles.circleBtn}>
                        <MaterialCommunityIcons name="trash-can" size={16} color={Colors.error} />
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <MaterialCommunityIcons name="chevron-right" size={20} color="#C9CED8" />
                  )}
                </View>

                <View style={styles.walletCardBottomRow}>
                  <View style={styles.walletHintPill}>
                    <MaterialCommunityIcons name="gesture-tap-hold" size={11} color={Colors.brand.blue} />
                    <Text style={styles.walletHintText}>Nhấn giữ để sửa/xóa</Text>
                  </View>

                  <View style={[styles.balancePill, { backgroundColor: item.balance < 0 ? 'rgba(248,113,113,0.10)' : 'rgba(34,197,94,0.10)' }]}>
                    <Text
                      style={[
                        styles.walletAmount,
                        {
                          color: item.balance < 0 ? Colors.expense : Colors.income,
                        },
                      ]}
                    >
                      {formatCurrencyFull(item.balance)}
                    </Text>
                  </View>
                </View>
              </View>

            </TouchableOpacity>
          );
        }}
      />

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
  safe: { flex: 1, backgroundColor: '#F8F9FB' },
  heroCard: {
    margin: 20,
    padding: 24,
    borderRadius: 28,
    position: 'relative',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    shadowColor: Colors.brand.purple,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  heroGlowTop: {
    position: 'absolute',
    top: -36,
    right: -28,
    width: 128,
    height: 128,
    borderRadius: 64,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  heroGlowBottom: {
    position: 'absolute',
    bottom: -42,
    left: -30,
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  heroAccentRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10,
  },
  heroAccentDotA: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#22C55E',
  },
  heroAccentDotB: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#60A5FA',
  },
  heroAccentDotC: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#F97316',
  },
  heroLabel: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.7)',
    textTransform: 'uppercase',
    letterSpacing: 1,
    fontWeight: '700',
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
    fontSize: 34,
    marginTop: 2,
    marginBottom: 10,
  },
  heroSubLabel: {
    ...Typography.xs,
    color: 'rgba(255,255,255,0.72)',
    fontWeight: '600',
    marginTop: 2,
    letterSpacing: 0.4,
  },
  heroBalanceBar: {
    height: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.18)',
    overflow: 'hidden',
    marginTop: 2,
    marginBottom: 12,
  },
  heroBalanceFill: {
    width: '74%',
    height: '100%',
    borderRadius: 999,
  },
  heroKpiRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  heroKpiCard: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 18,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  heroStatChipIncome: {
    backgroundColor: 'rgba(34,197,94,0.16)',
    borderColor: 'rgba(34,197,94,0.24)',
  },
  heroStatChipExpense: {
    backgroundColor: 'rgba(248,113,113,0.16)',
    borderColor: 'rgba(248,113,113,0.24)',
  },
  heroKpiValue: {
    ...Typography.smallBold,
    color: '#fff',
    fontSize: 16,
  },
  heroKpiLabel: {
    ...Typography.xs,
    color: 'rgba(255,255,255,0.72)',
    fontWeight: '600',
  },
  heroStatRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: 2,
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
  compareCard: {
    marginTop: Spacing.sm,
    backgroundColor: 'rgba(255,255,255,0.97)',
    borderRadius: 24,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.82)',
    shadowColor: '#2563EB',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 4,
  },
  compareAccentLine: {
    height: 4,
    borderRadius: 999,
    marginBottom: 10,
  },
  compareHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  compareTitle: {
    ...Typography.smallBold,
    color: Colors.text.primary,
    fontWeight: '700',
  },
  compareHint: {
    ...Typography.xs,
    color: Colors.text.secondary,
    fontWeight: '600',
  },
  compareModeContainer: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 12,
    backgroundColor: '#EEF3FF',
    borderRadius: 20,
    padding: 4,
  },
  compareModeTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    borderRadius: 14,
  },
  compareModeTabActive: {
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: Colors.brand.blue,
    shadowColor: Colors.brand.blue,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 2,
  },
  compareModeText: {
    ...Typography.xs,
    color: Colors.text.secondary,
    fontWeight: '600',
    fontSize: 12,
  },
  compareModeTextActive: {
    color: Colors.brand.blue,
    fontWeight: '700',
  },
  periodSelector: {
    marginBottom: 12,
    backgroundColor: '#F8FAFF',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(37,99,235,0.08)',
  },
  periodLabel: {
    ...Typography.xs,
    color: Colors.text.secondary,
    marginBottom: 6,
    fontWeight: '600',
  },
  periodControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  periodDateText: {
    ...Typography.xs,
    color: Colors.text.primary,
    fontWeight: '700',
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 8,
  },
  compareNavBtnDisabled: {
    opacity: 0.45,
  },
  compareControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  compareNavBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EEF3FF',
    borderWidth: 1,
    borderColor: 'rgba(37,99,235,0.10)',
  },
  compareMonthText: {
    ...Typography.xs,
    color: Colors.text.primary,
    fontWeight: '700',
    minWidth: 52,
    textAlign: 'center',
  },
  compareRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  compareCol: {
    flex: 1,
    backgroundColor: '#F8FAFF',
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(37,99,235,0.06)',
  },
  compareLabel: {
    ...Typography.xs,
    color: Colors.text.secondary,
  },
  compareValue: {
    ...Typography.smallBold,
    color: Colors.text.primary,
    marginTop: 2,
  },
  compareDelta: {
    ...Typography.xs,
    color: Colors.text.secondary,
    marginTop: 8,
  },
  compareDeltaUp: {
    color: Colors.income,
    fontWeight: '700',
  },
  compareDeltaDown: {
    color: Colors.expense,
    fontWeight: '700',
  },
  topWalletRow: {
    marginTop: Spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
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
    paddingHorizontal: 24,
    marginBottom: 15,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1A1A1A',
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
    width: 44,
    height: 44,
    borderRadius: 22,
    overflow: 'hidden',
  },
  addBtnSmall: {
    width: '100%',
    height: '100%',
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 5,
  },
  listContent: { paddingHorizontal: 0, flexGrow: 1, paddingTop: 10 },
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
  walletRowCard: {
    flexDirection: 'row',
    alignItems: 'stretch',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(37,99,235,0.08)',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 4,
  },
  walletRowCardActive: {
    borderColor: 'rgba(37,99,235,0.22)',
    shadowOpacity: 0.14,
    elevation: 6,
  },
  walletAccent: {
    width: 7,
  },
  walletCardContent: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  walletCardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  walletCardLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  walletDetails: {
    flex: 1,
    gap: 6,
  },
  walletTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  walletTypeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  walletTypeBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  walletCardBottomRow: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  walletHintPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#F3F7FF',
  },
  walletHintText: {
    fontSize: 11,
    color: Colors.text.secondary,
    fontWeight: '600',
  },
  balancePill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    alignItems: 'flex-end',
  },
  walletAmount: {
    fontSize: 16,
    fontWeight: '700',
  },
  quickActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  circleBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: 'rgba(37,99,235,0.12)',
  },
  addBtnDisabled: {
    opacity: 0.65,
  },
});

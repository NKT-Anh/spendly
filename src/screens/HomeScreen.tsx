// ============================================================
// SPENDLY - HomeScreen (Premium Fintech Design with Detail)
// ============================================================
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { NavigationProp, useNavigation } from '@react-navigation/native';
import dayjs from 'dayjs';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// Components
import { TransactionItem } from '../components/TransactionItem';
import { CATEGORIES } from '../constants/categories';
import { BorderRadius, Colors, Spacing, Typography } from '../constants/colors';
import { REPORT_PREVIOUS_PERIOD_LABEL } from '../constants/reportPeriods';

// Hooks & Types
import { useTransactions } from '../hooks/useTransactions';
import { useWallets } from '../hooks/useWallets';
import type { RootStackParamList } from '../navigation/RootNavigator';
import { useAuthStore } from '../store/authStore';
import { Transaction, TransactionGroup } from '../types';
import { formatCurrencyFull, formatDate } from '../utils/formatters';
import { buildReportStatistics } from '../utils/statistics';

interface StatMiniCardProps {
  label: string;
  amount: number;
  color: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  isPrivate: boolean;
}

const generateLast12Months = () => {
  const months = [];
  for (let i = 0; i < 12; i++) {
    const d = dayjs().subtract(i, 'month');
    months.push({ label: `Tháng ${d.format('M/YYYY')}`, value: d.format('YYYY-MM') });
  }
  return months;
};

export const HomeScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const user = useAuthStore((state) => state.user);
  
  // --- States ---
  const [isPrivate, setIsPrivate] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(dayjs().format('YYYY-MM'));
  const [selectedWalletId, setSelectedWalletId] = useState('all');
  const [selectedCategoryId, setSelectedCategoryId] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const [showWalletPicker, setShowWalletPicker] = useState(false);
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [isFilterExpanded, setIsFilterExpanded] = useState(false);

  const {
    transactions,
    groupedByDate,
    isLoading,
    totalExpenseThisMonth,
    totalIncomeThisMonth,
    refresh,
    fetchByMonth,
  } = useTransactions();
  const { wallets, isLoading: isWalletLoading } = useWallets();

  // --- Local Filtering Logic ---
  const localTransactions = useMemo(() => {
    return transactions.filter((tx) => {
      const matchWallet = selectedWalletId === 'all' || tx.walletId === selectedWalletId;
      const matchCategory = selectedCategoryId === 'all' || tx.categoryId === selectedCategoryId;
      
      const query = searchQuery.trim().toLowerCase();
      const matchSearch = query === '' || 
                          (tx.note && tx.note.toLowerCase().includes(query)) || 
                          tx.categoryName.toLowerCase().includes(query) ||
                          String(tx.amount).includes(query);
                          
      return matchWallet && matchCategory && matchSearch;
    });
  }, [transactions, selectedWalletId, selectedCategoryId, searchQuery]);

  const filteredData = useMemo(() => {
    if (selectedWalletId === 'all' && selectedCategoryId === 'all' && searchQuery.trim() === '') {
      return {
        grouped: groupedByDate,
        expense: totalExpenseThisMonth,
        income: totalIncomeThisMonth
      };
    }
    
    const map = new Map<string, TransactionGroup>();
    let expense = 0;
    let income = 0;
    
    for (const tx of localTransactions) {
      if (!map.has(tx.date)) {
        map.set(tx.date, { date: tx.date, transactions: [], totalExpense: 0, totalIncome: 0 });
      }
      const group = map.get(tx.date)!;
      group.transactions.push(tx);
      
      if (tx.type === 'expense') group.totalExpense += tx.amount;
      else group.totalIncome += tx.amount;
      
      if (tx.month === selectedMonth) {
        if (tx.type === 'expense') expense += tx.amount;
        else income += tx.amount;
      }
    }
    
    return {
      grouped: Array.from(map.values()).sort((a, b) => b.date.localeCompare(a.date)),
      expense,
      income
    };
  }, [localTransactions, selectedWalletId, selectedCategoryId, searchQuery, groupedByDate, totalExpenseThisMonth, totalIncomeThisMonth, selectedMonth]);

  const displayedGrouped = filteredData.grouped;
  const displayedExpense = filteredData.expense;
  const displayedIncome = filteredData.income;

  const monthlyStats = useMemo(() => buildReportStatistics(localTransactions, 'month'), [localTransactions]);

  const compareLabel = REPORT_PREVIOUS_PERIOD_LABEL.month;
  const netBalance = useMemo(
    () => wallets.reduce((sum, wallet) => sum + wallet.balance, 0),
    [wallets]
  );
  const balanceDelta = monthlyStats.comparison.balanceDelta;

  // --- Handlers ---
  const handleOpenDetail = (tx: Transaction) => {
    navigation.navigate('TransactionDetail', { transaction: tx });
  };
  
  const handleMonthSelect = (month: string) => {
    setSelectedMonth(month);
    setShowMonthPicker(false);
    if (user?.id) fetchByMonth(user.id, month);
  };
  
  const handleWalletSelect = (walletId: string) => {
    setSelectedWalletId(walletId);
    setShowWalletPicker(false);
  };
  
  const handleCategorySelect = (categoryId: string) => {
    setSelectedCategoryId(categoryId);
    setShowCategoryPicker(false);
  };

  // --- Render Helpers ---
  const StatMiniCard = ({ label, amount, color, icon, isPrivate }: StatMiniCardProps) => (
    <View style={styles.miniCard}>
      <View style={[styles.miniIconBg, { backgroundColor: color + '15' }]}>
        <Ionicons name={icon} size={18} color={color} />
      </View>
      <View>
        <Text style={styles.miniLabel}>{label}</Text>
        <Text style={[styles.miniAmount, { color: Colors.text.primary }]}>
          {isPrivate ? "••••" : formatCurrencyFull(amount)}
        </Text>
      </View>
    </View>
  );

  const renderGroup = ({ item }: { item: TransactionGroup }) => (
    <View style={styles.group}>
      <View style={styles.groupHeader}>
        <Text style={styles.groupDate}>{formatDate(item.date)}</Text>
        <View style={styles.groupTotalWrap}>
          {item.totalExpense > 0 && (
            <Text style={styles.groupExpense}>-{formatCurrencyFull(item.totalExpense)}</Text>
          )}
          {item.totalIncome > 0 && (
            <Text style={styles.groupIncome}>+{formatCurrencyFull(item.totalIncome)}</Text>
          )}
        </View>
      </View>

      <View style={styles.groupCard}>
        {item.transactions.map((tx, i) => (
          <React.Fragment key={tx.id}>
            <TransactionItem
              transaction={tx}
              onPress={() => handleOpenDetail(tx)}
            />
            {i < item.transactions.length - 1 && <View style={styles.divider} />}
          </React.Fragment>
        ))}
      </View>
    </View>
  );

  const ListHeader = () => {
    const selectedMonthLabel = generateLast12Months().find(m => m.value === selectedMonth)?.label;
    const selectedWallet = wallets.find(w => w.id === selectedWalletId);
    
    return (
    <View style={styles.headerContainer}>
      <LinearGradient
        colors={Colors.brand.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.heroCard}
      >
        <View style={styles.heroTop}>
          <Text style={styles.heroLabel}>Tổng số dư</Text>
          <TouchableOpacity onPress={() => setIsPrivate(!isPrivate)} activeOpacity={0.7}>
            <Ionicons
              name={isPrivate ? "eye-off" : "eye"}
              size={20}
              color="rgba(255,255,255,0.7)"
            />
          </TouchableOpacity>
        </View>

        <Text style={styles.heroAmount}>
          {isPrivate ? "••••••••" : formatCurrencyFull(netBalance)}
        </Text>

        <View style={styles.heroBottom}>
          <View style={styles.deltaBadge}>
            <Ionicons
              name={balanceDelta >= 0 ? "trending-up" : "trending-down"}
              size={12}
              color="white"
            />
            <Text style={styles.deltaText}>
              {formatCurrencyFull(Math.abs(balanceDelta))} so với {compareLabel}
            </Text>
          </View>
        </View>
      </LinearGradient>

      <View style={styles.summaryRow}>
        <StatMiniCard
          label="Thu nhập"
          amount={displayedIncome}
          color={Colors.income}
          icon="arrow-down-circle"
          isPrivate={isPrivate}
        />
        <StatMiniCard
          label="Chi tiêu"
          amount={displayedExpense}
          color={Colors.expense}
          icon="arrow-up-circle"
          isPrivate={isPrivate}
        />
      </View>

      <View style={styles.walletSummaryCard}>
        <View style={styles.walletSummaryHeader}>
          <Text style={styles.walletSummaryTitle}>Ví cá nhân</Text>
          <Text style={styles.walletSummaryMeta}>{wallets.length} ví</Text>
        </View>

        {isWalletLoading ? (
          <ActivityIndicator size="small" color={Colors.brand.purple} style={styles.walletLoading} />
        ) : wallets.length === 0 ? (
          <Text style={styles.walletEmpty}>Chưa có dữ liệu ví</Text>
        ) : (
          wallets.slice(0, 3).map((wallet) => (
            <View key={wallet.id} style={styles.walletRow}>
              <View style={[styles.walletDot, { backgroundColor: wallet.color || Colors.brand.purple }]} />
              <Text style={styles.walletName}>{wallet.name}</Text>
              <Text
                style={[
                  styles.walletAmount,
                  { color: wallet.balance < 0 ? Colors.expense : wallet.balance > 0 ? Colors.income : Colors.text.primary },
                ]}
              >
                {formatCurrencyFull(wallet.balance)}
              </Text>
            </View>
          ))
        )}
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          Giao dịch tháng {dayjs(selectedMonth).format('M')}
        </Text>
        <TouchableOpacity 
          style={[styles.funnelBtn, isFilterExpanded && styles.funnelBtnActive]} 
          onPress={() => setIsFilterExpanded(!isFilterExpanded)}
          activeOpacity={0.7}
        >
          <Ionicons name="filter" size={18} color={isFilterExpanded ? '#fff' : Colors.text.secondary} />
        </TouchableOpacity>
      </View>

      {isFilterExpanded && (
        <View style={styles.filterSection}>
          <View style={styles.searchContainer}>
            <Ionicons name="search" size={18} color={Colors.text.hint} style={styles.searchIcon} />
            <TextInput
              style={styles.searchInput}
              placeholder="Tìm kiếm giao dịch, số tiền..."
              placeholderTextColor={Colors.text.hint}
              value={searchQuery}
              onChangeText={setSearchQuery}
              returnKeyType="search"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{top:10,right:10,bottom:10,left:10}}>
                <Ionicons name="close-circle" size={18} color={Colors.text.secondary} />
              </TouchableOpacity>
            )}
          </View>

          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false} 
            contentContainerStyle={styles.filterRow}
          >
            <TouchableOpacity style={styles.filterBtn} onPress={() => setShowMonthPicker(true)}>
              <Ionicons name="calendar-outline" size={16} color={Colors.text.secondary} />
              <Text style={styles.filterText}>{selectedMonthLabel}</Text>
              <Ionicons name="chevron-down" size={14} color={Colors.text.hint} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.filterBtn} onPress={() => setShowWalletPicker(true)}>
              <Ionicons name="wallet-outline" size={16} color={Colors.text.secondary} />
              <Text style={styles.filterText} numberOfLines={1} ellipsizeMode="tail">
                {selectedWallet ? selectedWallet.name : 'Tất cả ví'}
              </Text>
              <Ionicons name="chevron-down" size={14} color={Colors.text.hint} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.filterBtn} onPress={() => setShowCategoryPicker(true)}>
              <MaterialCommunityIcons name="tag-outline" size={16} color={Colors.text.secondary} />
              <Text style={styles.filterText} numberOfLines={1} ellipsizeMode="tail">
                {selectedCategoryId === 'all' ? 'Tất cả danh mục' : CATEGORIES.find(c => c.id === selectedCategoryId)?.name || 'Tất cả danh mục'}
              </Text>
              <Ionicons name="chevron-down" size={14} color={Colors.text.hint} />
            </TouchableOpacity>
          </ScrollView>
        </View>
      )}
    </View>
  );
  }

  if (isLoading && displayedGrouped.length === 0) {
    return (
      <View style={[styles.safe, styles.centered]}>
        <ActivityIndicator size="large" color={Colors.brand.purple} />
      </View>
    );
  }

  const renderModals = () => (
    <>
      <Modal visible={showMonthPicker} transparent animationType="fade" onRequestClose={() => setShowMonthPicker(false)}>
        <TouchableOpacity activeOpacity={1} style={styles.modalOverlay} onPress={() => setShowMonthPicker(false)}>
          <TouchableOpacity activeOpacity={1} style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.modalTitle}>Chọn tháng</Text>
            <ScrollView style={styles.modalList} showsVerticalScrollIndicator={false}>
              {generateLast12Months().map((item) => {
                const isSelected = item.value === selectedMonth;
                return (
                  <TouchableOpacity
                    key={item.value}
                    style={[styles.modalItem, isSelected && styles.modalItemActive]}
                    onPress={() => handleMonthSelect(item.value)}
                  >
                    <Text style={[styles.modalItemText, isSelected && styles.modalItemTextActive]}>{item.label}</Text>
                    {isSelected && <Ionicons name="checkmark-circle" size={18} color={Colors.brand.purple} />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      <Modal visible={showWalletPicker} transparent animationType="fade" onRequestClose={() => setShowWalletPicker(false)}>
        <TouchableOpacity activeOpacity={1} style={styles.modalOverlay} onPress={() => setShowWalletPicker(false)}>
          <TouchableOpacity activeOpacity={1} style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.modalTitle}>Chọn ví</Text>
            <ScrollView style={styles.modalList} showsVerticalScrollIndicator={false}>
              <TouchableOpacity
                style={[styles.modalItem, selectedWalletId === 'all' && styles.modalItemActive]}
                onPress={() => handleWalletSelect('all')}
              >
                <View style={styles.walletOptionRow}>
                  <Ionicons name="layers" size={18} color={selectedWalletId === 'all' ? Colors.brand.purple : Colors.text.secondary} />
                  <Text style={[styles.modalItemText, selectedWalletId === 'all' && styles.modalItemTextActive]}>Tất cả ví</Text>
                </View>
                {selectedWalletId === 'all' && <Ionicons name="checkmark-circle" size={18} color={Colors.brand.purple} />}
              </TouchableOpacity>
              
              {wallets.map((wallet) => {
                const isSelected = wallet.id === selectedWalletId;
                const itemColor = wallet.color || Colors.brand.purple;
                return (
                  <TouchableOpacity
                    key={wallet.id}
                    style={[styles.modalItem, isSelected && { backgroundColor: `${itemColor}15` }]}
                    onPress={() => handleWalletSelect(wallet.id)}
                  >
                    <View style={styles.walletOptionRow}>
                      <View style={[styles.walletOptionDot, { backgroundColor: itemColor }]} />
                      <MaterialCommunityIcons name={(wallet.icon || 'wallet') as never} size={15} color={itemColor} />
                      <Text style={[styles.modalItemText, isSelected && { color: itemColor }]}>{wallet.name}</Text>
                    </View>
                    {isSelected && <Ionicons name="checkmark-circle" size={18} color={itemColor} />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      <Modal visible={showCategoryPicker} transparent animationType="fade" onRequestClose={() => setShowCategoryPicker(false)}>
        <TouchableOpacity activeOpacity={1} style={styles.modalOverlay} onPress={() => setShowCategoryPicker(false)}>
          <TouchableOpacity activeOpacity={1} style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.modalTitle}>Chọn danh mục</Text>
            <ScrollView style={styles.modalList} showsVerticalScrollIndicator={false}>
              <TouchableOpacity
                style={[styles.modalItem, selectedCategoryId === 'all' && styles.modalItemActive]}
                onPress={() => handleCategorySelect('all')}
              >
                <View style={styles.walletOptionRow}>
                  <MaterialCommunityIcons name="tag-multiple" size={18} color={selectedCategoryId === 'all' ? Colors.brand.purple : Colors.text.secondary} />
                  <Text style={[styles.modalItemText, selectedCategoryId === 'all' && styles.modalItemTextActive]}>Tất cả danh mục</Text>
                </View>
                {selectedCategoryId === 'all' && <Ionicons name="checkmark-circle" size={18} color={Colors.brand.purple} />}
              </TouchableOpacity>
              
              {CATEGORIES.map((category) => {
                const isSelected = category.id === selectedCategoryId;
                const itemColor = category.color;
                return (
                  <TouchableOpacity
                    key={category.id}
                    style={[styles.modalItem, isSelected && { backgroundColor: `${itemColor}15` }]}
                    onPress={() => handleCategorySelect(category.id)}
                  >
                    <View style={styles.walletOptionRow}>
                      <View style={[styles.walletOptionDot, { backgroundColor: itemColor }]} />
                      <MaterialCommunityIcons name={(category.icon || 'tag') as never} size={15} color={itemColor} />
                      <Text style={[styles.modalItemText, isSelected && { color: itemColor }]}>{category.name}</Text>
                    </View>
                    {isSelected && <Ionicons name="checkmark-circle" size={18} color={itemColor} />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </>
  );

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.safe}>
      <FlatList
        data={displayedGrouped}
        keyExtractor={(item) => item.date}
        renderItem={renderGroup}
        ListHeaderComponent={ListHeader}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="receipt-outline" size={40} color={Colors.text.disabled} />
            </View>
            <Text style={styles.emptyTitle}>Chưa có giao dịch</Text>
            <Text style={styles.emptySubtitle}>Bắt đầu quản lý tài chính bằng cách thêm giao dịch mới</Text>
          </View>
        }
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={refresh}
            tintColor={Colors.brand.purple}
            colors={[Colors.brand.purple]}
          />
        }
      />
      {renderModals()}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg.primary },
  centered: { alignItems: 'center', justifyContent: 'center' },
  listContent: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: 140,
    flexGrow: 1,
  },
  headerContainer: { marginBottom: Spacing.lg },
  heroCard: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    ...Platform.select({
      ios: {
        shadowColor: Colors.brand.purple,
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.3,
        shadowRadius: 16,
      },
      android: { elevation: 8 },
    }),
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.xs,
  },
  heroLabel: {
    ...Typography.small,
    color: 'rgba(255,255,255,0.85)',
    fontWeight: '600',
  },
  heroAmount: {
    ...Typography.h1,
    color: 'white',
    fontSize: 34,
    letterSpacing: -0.5,
  },
  heroBottom: { marginTop: Spacing.md },
  deltaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    alignSelf: 'flex-start',
  },
  deltaText: {
    color: 'white',
    ...Typography.xs,
    fontWeight: '700',
    marginLeft: 6,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginBottom: Spacing.lg,
  },
  miniCard: {
    flex: 1,
    backgroundColor: Colors.bg.secondary,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border.card,
  },
  miniIconBg: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniLabel: { ...Typography.xs, color: Colors.text.secondary, marginBottom: 2 },
  miniAmount: { ...Typography.bodyBold, fontSize: 16 },
  walletSummaryCard: {
    backgroundColor: Colors.bg.secondary,
    borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border.card,
  },
  walletSummaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.xs,
  },
  walletSummaryTitle: { ...Typography.smallBold, color: Colors.text.primary },
  walletSummaryMeta: { ...Typography.xs, color: Colors.text.secondary },
  walletLoading: { paddingVertical: Spacing.sm },
  walletEmpty: { ...Typography.small, color: Colors.text.secondary, paddingVertical: Spacing.xs },
  walletRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  walletDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  walletName: { ...Typography.small, color: Colors.text.primary, flex: 1 },
  walletAmount: { ...Typography.smallBold, color: Colors.text.primary },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  sectionTitle: { ...Typography.h3, color: Colors.text.primary },
  funnelBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.bg.secondary,
    borderWidth: 1,
    borderColor: Colors.border.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  funnelBtnActive: {
    backgroundColor: Colors.brand.purple,
    borderColor: Colors.brand.purple,
  },
  seeAllText: { ...Typography.smallBold, color: Colors.brand.purple },
  group: { marginBottom: Spacing.lg },
  groupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
    paddingHorizontal: 4,
  },
  groupDate: { ...Typography.smallBold, color: Colors.text.secondary, textTransform: 'uppercase' },
  groupTotalWrap: { flexDirection: 'row', gap: 10 },
  groupExpense: { ...Typography.smallBold, color: Colors.expense },
  groupIncome: { ...Typography.smallBold, color: Colors.income },
  groupCard: {
    backgroundColor: Colors.bg.primary,
    borderRadius: BorderRadius.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border.default,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
      },
      android: { elevation: 2 },
    }),
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border.default,
    marginHorizontal: Spacing.md,
  },
  emptyContainer: {
    alignItems: 'center',
    marginTop: Spacing.xxl,
    paddingHorizontal: Spacing.xl
  },
  emptyIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.bg.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  emptyTitle: { ...Typography.h3, color: Colors.text.primary, marginBottom: 8 },
  emptySubtitle: { ...Typography.body, color: Colors.text.secondary, textAlign: 'center' },
  filterSection: { marginBottom: Spacing.md },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bg.secondary,
    borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing.md,
    height: 42,
    borderWidth: 1,
    borderColor: Colors.border.card,
    marginBottom: Spacing.sm,
  },
  searchIcon: { marginRight: 8 },
  searchInput: {
    flex: 1,
    ...Typography.body,
    color: Colors.text.primary,
    height: '100%',
  },
  filterRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    paddingHorizontal: 2,
  },
  filterBtn: {
    height: 38,
    backgroundColor: Colors.bg.secondary,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.border.card,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 8,
  },
  filterText: {
    flex: 1,
    ...Typography.smallBold,
    color: Colors.text.primary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
  },
  modalCard: {
    backgroundColor: Colors.bg.primary,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    maxHeight: '60%',
  },
  modalTitle: { ...Typography.bodyBold, color: Colors.text.primary, marginBottom: 10 },
  modalList: { maxHeight: 280 },
  modalItem: {
    height: 48,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalItemActive: { backgroundColor: `${Colors.brand.purple}10` },
  modalItemText: { ...Typography.smallBold, color: Colors.text.primary },
  modalItemTextActive: { color: Colors.brand.purple },
  walletOptionRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  walletOptionDot: { width: 8, height: 8, borderRadius: 4 },
});
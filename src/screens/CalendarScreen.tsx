// ============================================================
// SPENDLY - CalendarScreen
// Monthly calendar view with transaction summary per day
// ============================================================
import dayjs from 'dayjs';
import React, { useState } from 'react';
import {
    SectionList,
    StyleSheet,
    Text,
    View
} from 'react-native';
import { NavigationProp, useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CalendarView } from '../components/CalendarView';
import { TransactionItem } from '../components/TransactionItem';
import { BorderRadius, Colors, Spacing, Typography } from '../constants/colors';
import { useCalendar } from '../hooks/useCalendar';
import type { RootStackParamList } from '../navigation/RootNavigator';
import { TransactionStore, useTransactionStore } from '../store/transactionStore';
import { Transaction } from '../types';
import { formatCurrencyFull, formatDate } from '../utils/formatters';

export const CalendarScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const [selectedDate, setSelectedDate] = useState<string | null>(dayjs().format('YYYY-MM-DD'));
  const { calendarDays, goToPrevMonth, goToNextMonth, canGoNext, monthLabel } =
    useCalendar();
  const transactions = useTransactionStore(
    (s: TransactionStore) => s.transactions
  );

  // Filter transactions for selected date
  const selectedTransactions: Transaction[] = selectedDate
    ? transactions.filter((tx: Transaction) => tx.date === selectedDate)
    : [];

  const selectedExpense = selectedTransactions
    .filter((tx: Transaction) => tx.type === 'expense')
    .reduce((sum: number, tx: Transaction) => sum + tx.amount, 0);
  const selectedIncome = selectedTransactions
    .filter((tx: Transaction) => tx.type === 'income')
    .reduce((sum: number, tx: Transaction) => sum + tx.amount, 0);

  const handleOpenDetail = (tx: Transaction) => {
    navigation.navigate('TransactionDetail', { transaction: tx });
  };

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.safe}>
      <SectionList
        sections={
          selectedDate && selectedTransactions.length > 0
            ? [{ title: selectedDate, data: selectedTransactions }]
            : []
        }
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TransactionItem transaction={item} onPress={() => handleOpenDetail(item)} />
        )}
        renderSectionHeader={() => (
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionDate}>{formatDate(selectedDate!)}</Text>
            <View style={styles.sectionTotals}>
              {selectedExpense > 0 && (
                <Text style={{ color: Colors.expense, ...Typography.smallBold }}>
                  -{formatCurrencyFull(selectedExpense)}
                </Text>
              )}
              {selectedIncome > 0 && (
                <Text style={{ color: Colors.income, ...Typography.smallBold }}>
                  +{formatCurrencyFull(selectedIncome)}
                </Text>
              )}
            </View>
          </View>
        )}
        ListHeaderComponent={
          <View>
            {/* Calendar */}
            <CalendarView
              monthLabel={monthLabel}
              calendarDays={calendarDays}
              canGoNext={canGoNext}
              onPrevMonth={goToPrevMonth}
              onNextMonth={goToNextMonth}
              selectedDate={selectedDate}
              onDayPress={(date) => setSelectedDate((prev) => (prev === date ? null : date))}
            />

            {/* Selected day or empty hint */}
            {selectedDate ? (
              selectedTransactions.length === 0 ? (
                <View style={styles.emptyDay}>
                  <Text style={styles.emptyDayText}>Không có giao dịch ngày này</Text>
                </View>
              ) : (
                <View style={styles.listCard}>
                  {/* header rendered by section */}
                </View>
              )
            ) : (
              <View style={styles.hint}>
                <Text style={styles.hintText}>Chọn một ngày để xem giao dịch</Text>
              </View>
            )}
          </View>
        }
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        renderSectionFooter={() => <View style={{ height: 8 }} />}
        ItemSeparatorComponent={() => (
          <View style={{ height: 1, backgroundColor: Colors.border.default, marginHorizontal: Spacing.md }} />
        )}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg.primary },
  listContent: { paddingBottom: 200, paddingTop: Spacing.sm },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.bg.tertiary,
    marginHorizontal: Spacing.md,
    marginTop: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  sectionDate: { ...Typography.smallBold, color: Colors.text.primary },
  sectionTotals: { flexDirection: 'row', gap: Spacing.sm },
  listCard: {
    backgroundColor: Colors.bg.secondary,
    marginHorizontal: Spacing.md,
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
    marginTop: Spacing.sm,
  },
  emptyDay: {
    alignItems: 'center',
    padding: Spacing.xl,
  },
  emptyDayText: { ...Typography.body, color: Colors.text.secondary },
  hint: {
    alignItems: 'center',
    padding: Spacing.lg,
  },
  hintText: { ...Typography.small, color: Colors.text.hint },
});

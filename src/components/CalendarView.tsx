// ============================================================
// SPENDLY - CalendarView (Optimized Light & Vibrant)
// ============================================================
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { BorderRadius, Colors, Spacing, Typography } from '../constants/colors';
import { CalendarDay } from '../types';
import { formatCurrency } from '../utils/formatters';

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

interface CalendarViewProps {
  monthLabel: string;
  calendarDays: CalendarDay[];
  canGoNext: boolean;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onDayPress?: (date: string) => void;
  selectedDate: string | null; // <-- Thêm dòng này
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  monthLabel,
  calendarDays,
  canGoNext,
  onPrevMonth,
  onNextMonth,
  
  onDayPress,
  selectedDate,
}) => {
  return (
    <View style={styles.container}>
      {/* Month Navigation */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.navBtn} onPress={onPrevMonth} activeOpacity={0.6}>
          <Ionicons name="chevron-back" size={20} color={Colors.text.primary} />
        </TouchableOpacity>
        
        <Text style={styles.monthLabel}>{monthLabel}</Text>
        
        <TouchableOpacity
          style={[styles.navBtn, !canGoNext && styles.navBtnDisabled]}
          onPress={onNextMonth}
          disabled={!canGoNext}
          activeOpacity={0.6}
        >
          <Ionicons 
            name="chevron-forward" 
            size={20} 
            color={canGoNext ? Colors.text.primary : Colors.text.disabled} 
          />
        </TouchableOpacity>
      </View>

      {/* Weekday headers */}
      <View style={styles.weekdayRow}>
        {WEEKDAYS.map((d) => (
          <Text key={d} style={styles.weekday}>{d}</Text>
        ))}
      </View>

      {/* Calendar grid */}
      <View style={styles.grid}>
        {calendarDays.map((day) => (
          <CalendarCell
            key={day.date}
            day={day}
            isSelected={day.date === selectedDate}
            onPress={() => !day.isFuture && onDayPress?.(day.date)}
          />
        ))}
      </View>
    </View>
  );
};

const CalendarCell: React.FC<{ day: CalendarDay; isSelected: boolean; onPress: () => void }> = ({
  day,
  onPress,
  isSelected,
}) => {
  const dayNum = parseInt(day.date.split('-')[2], 10);

  return (
    <TouchableOpacity
      style={[
        styles.cell,
        day.isToday && styles.cellToday,
        isSelected && styles.cellSelected, // Áp dụng nền khi được chọn
        !day.isCurrentMonth && styles.cellOtherMonth,
      ]}
      onPress={onPress}
      disabled={day.isFuture}
      activeOpacity={0.5}
    >
      <Text
        style={[
          styles.dayNum,
          day.isToday && styles.dayNumToday,
          isSelected && styles.dayNumSelected, // Đổi màu chữ trắng khi được chọn
          day.isFuture && styles.dayNumFuture,
          !day.isCurrentMonth && styles.dayNumOtherMonth,
        ]}
      >
        {dayNum}
      </Text>

      <View style={styles.indicatorArea}>
        {day.hasTransactions && day.isCurrentMonth && !day.isFuture ? (
          <>
            <View style={styles.dotRow}>
              {/* Nếu được chọn, đổi chấm sang màu trắng để nổi bật trên nền tím */}
              {day.totalExpense > 0 && (
                <View style={[styles.dot, { backgroundColor: isSelected ? '#FFF' : Colors.expense }]} />
              )}
              {day.totalIncome > 0 && (
                <View style={[styles.dot, { backgroundColor: isSelected ? '#FFF' : Colors.income }]} />
              )}
            </View>
            
            {day.totalExpense > 0 && (
              <Text style={[styles.amountLabel, isSelected && { color: '#FFF' }]} numberOfLines={1}>
                {formatCurrency(day.totalExpense)}
              </Text>
            )}
          </>
        ) : (
          <View style={styles.emptyIndicator} />
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.bg.primary,
    borderRadius: BorderRadius.xl,
    paddingVertical: Spacing.md,
    // Xóa marginHorizontal ở đây nếu container cha (như CalendarScreen) đã có padding
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.lg,
    paddingHorizontal: Spacing.sm,
  },
  navBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Colors.bg.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBtnDisabled: {
    opacity: 0.3,
  },
  cell: {
    width: `${100 / 7}%`,
    height: 64,
    alignItems: 'center',
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  cellSelected: {
    backgroundColor: Colors.brand.purple, // Nền tím đậm
    borderColor: Colors.brand.purple,
    // Đổ bóng nhẹ để nổi bật
    elevation: 4,
    shadowColor: Colors.brand.purple,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  dayNumSelected: {
    color: '#FFFFFF', // Chữ trắng
    fontWeight: '800',
  },
  cellToday: {
    backgroundColor: `${Colors.brand.purple}10`,
    borderColor: `${Colors.brand.purple}20`,
  },
  monthLabel: {
    ...Typography.h3,
    fontSize: 17,
    color: Colors.text.primary,
    fontWeight: '700',
    textTransform: 'capitalize',
  },
  weekdayRow: {
    flexDirection: 'row',
    marginBottom: Spacing.sm,
  },
  weekday: {
    flex: 1,
    textAlign: 'center',
    ...Typography.xs,
    fontWeight: '600',
    color: Colors.text.disabled,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  // cell: {
  //   width: `${100 / 7}%`,
  //   height: 64, // Tăng chiều cao để UI thông thoáng hơn
  //   alignItems: 'center',
  //   paddingVertical: 6,
  //   borderRadius: 12,
  //   borderWidth: 1,
  //   borderColor: 'transparent',
  // },
  // cellToday: {
  //   backgroundColor: `${Colors.brand.purple}10`, // Nền tím Pastel siêu nhẹ
  //   borderColor: `${Colors.brand.purple}20`,
  // },
  cellOtherMonth: {
    opacity: 0.3,
  },
  dayNum: {
    ...Typography.smallBold,
    color: Colors.text.primary,
    fontSize: 14,
  },
  dayNumToday: {
    color: Colors.brand.purple,
    fontWeight: '800',
  },
  dayNumFuture: {
    color: Colors.text.hint,
  },
  dayNumOtherMonth: {
    color: Colors.text.hint,
  },
  indicatorArea: {
    alignItems: 'center',
    justifyContent: 'flex-start',
    flex: 1,
    width: '100%',
    paddingHorizontal: 2,
  },
  dotRow: {
    flexDirection: 'row',
    gap: 3,
    marginTop: 4,
    marginBottom: 2,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  amountLabel: {
    fontSize: 8,
    fontWeight: '600',
    color: Colors.expense,
    textAlign: 'center',
  },
  emptyIndicator: {
    height: 12, // Giữ chỗ để lưới không bị nhảy khi có data
  },
});
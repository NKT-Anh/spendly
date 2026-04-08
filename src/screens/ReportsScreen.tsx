import { Ionicons } from '@expo/vector-icons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useNavigation } from '@react-navigation/native';
import dayjs from 'dayjs';
import weekOfYear from 'dayjs/plugin/weekOfYear';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { LineChart } from 'react-native-chart-kit';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getCategoryById } from '../constants/categories';
import { BorderRadius, Colors, Spacing, Typography } from '../constants/colors';
import { REPORT_PERIOD_OPTIONS, REPORT_PREVIOUS_PERIOD_LABEL } from '../constants/reportPeriods';
import { useTransactions } from '../hooks/useTransactions';
import { PeriodSummary, ReportPeriod, Transaction } from '../types';
import { formatCurrency, formatCurrencyFull } from '../utils/formatters';
import { buildReportStatistics } from '../utils/statistics';

dayjs.extend(weekOfYear);

const SCREEN_WIDTH = Dimensions.get('window').width;
const MINI_CARD_WIDTH = (SCREEN_WIDTH - Spacing.md * 2 - Spacing.sm) / 2;
const TREND_CHART_WIDTH = SCREEN_WIDTH - Spacing.md * 2 - Spacing.sm * 2;
const RECENT_ITEMS_LIMIT = 3;

// ─── Helpers ────────────────────────────────────────────────────────────────

const getPeriodLabel = (date: dayjs.Dayjs, period: ReportPeriod): string => {
  switch (period) {
    case 'day':
      return date.format('DD/MM/YYYY');
    case 'week': {
      const weekNum = date.week();
      const year = date.year();
      const weekStart = date.startOf('week');
      const weekEnd = date.endOf('week');
      return `Tuần ${weekNum} (${weekStart.format('DD/MM')} - ${weekEnd.format('DD/MM')}), ${year}`;
    }
    case 'month': {
      const month = date.month() + 1;
      const year = date.year();
      return `Tháng ${month}, ${year}`;
    }
    case 'year':
      return `Năm ${date.year()}`;
    default:
      return date.format('DD/MM/YYYY');
  }
};

// ─── useAnimatedNumber – animates a numeric value on change ─────────────────

function useAnimatedNumber(value: number, duration = 600) {
  const animated = useRef(new Animated.Value(0)).current;
  const prevRef = useRef(0);
  const displayRef = useRef(0);
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const from = prevRef.current;
    prevRef.current = value;
    animated.setValue(0);
    Animated.timing(animated, {
      toValue: 1,
      duration,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
    const id = animated.addListener(({ value: t }) => {
      const cur = Math.round(from + (value - from) * t);
      displayRef.current = cur;
      setDisplay(cur);
    });
    return () => animated.removeListener(id);
  }, [value, duration]);

  return display;
}

// ─── AnimatedNumber ──────────────────────────────────────────────────────────

const AnimatedNumber: React.FC<{
  value: number;
  style?: object;
  formatter?: (n: number) => string;
  numberOfLines?: number;
}> = ({ value, style, formatter = formatCurrencyFull, numberOfLines }) => {
  const display = useAnimatedNumber(value);
  return (
    <Text style={style} numberOfLines={numberOfLines}>
      {formatter(display)}
    </Text>
  );
};

// ─── SummaryCard ─────────────────────────────────────────────────────────────

const SummaryCard = ({
  title,
  value,
  delta,
  color,
  icon,
  positiveIsGood = true,
  delay = 0,
}: {
  title: string;
  value: number;
  delta: number;
  color: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  positiveIsGood?: boolean;
  delay?: number;
}) => {
  const isPositive = delta >= 0;
  const isGood = positiveIsGood ? delta >= 0 : delta <= 0;

  // Slide-up + fade on mount / update
  const slideAnim = useRef(new Animated.Value(24)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    slideAnim.setValue(24);
    fadeAnim.setValue(0);
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 420,
        delay,
        easing: Easing.out(Easing.back(1.6)),
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 380,
        delay,
        useNativeDriver: true,
      }),
    ]).start();
  }, [value]);

  return (
    <Animated.View
      style={[
        styles.summaryCard,
        { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
      ]}
    >
      <View style={styles.summaryTop}>
        <View style={[styles.cardIconBg, { backgroundColor: color + '15' }]}>
          <Ionicons name={icon} size={16} color={color} />
        </View>
        <Text style={styles.cardLabel}>{title}</Text>
      </View>

      <AnimatedNumber
        value={value}
        style={[styles.cardAmount, { color }]}
        numberOfLines={1}
      />

      <View style={styles.cardDelta}>
        <Ionicons
          name={isGood ? 'trending-up' : 'trending-down'}
          size={12}
          color={isGood ? Colors.income : Colors.expense}
        />
        <AnimatedNumber
          value={Math.abs(delta)}
          formatter={(n) => (isPositive ? '+' : '-') + formatCurrencyFull(n)}
          style={[styles.cardDeltaText, { color: isGood ? Colors.income : Colors.expense }]}
          numberOfLines={1}
        />
      </View>
    </Animated.View>
  );
};

// ─── NetCard ──────────────────────────────────────────────────────────────────

const NetCard = ({
  current,
  previous,
  compareLabel,
}: {
  current: PeriodSummary;
  previous: PeriodSummary;
  compareLabel: string;
}) => {
  const currentNet = current.balance;
  const previousNet = previous.balance;
  const delta = currentNet - previousNet;

  // Pulse glow effect
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(16)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Entry animation
    slideAnim.setValue(16);
    fadeAnim.setValue(0);
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 480,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();

    // Continuous subtle pulse
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.015,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [currentNet]);

  return (
    <Animated.View
      style={{
        opacity: fadeAnim,
        transform: [{ translateY: slideAnim }, { scale: pulseAnim }],
        marginBottom: Spacing.xs,
        borderRadius: BorderRadius.lg,
        // shadow for glow
        shadowColor: Colors.brand.purple,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.35,
        shadowRadius: 16,
        elevation: 10,
      }}
    >
      <LinearGradient
        colors={Colors.brand.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.netCard}
      >
        <View style={styles.netTop}>
          <Text style={styles.netLabel}>Cân đối thu chi</Text>
        </View>

        <AnimatedNumber
          value={currentNet}
          formatter={(n) => (n >= 0 ? '+' : '') + formatCurrencyFull(n)}
          style={styles.netValue}
        />

        <View style={styles.netBottom}>
          <View style={styles.deltaBadge}>
            <Ionicons
              name={delta >= 0 ? 'trending-up' : 'trending-down'}
              size={12}
              color="white"
            />
            <Text style={styles.deltaTextWhite}>
              {delta >= 0 ? '+' : ''}
              {formatCurrencyFull(delta)} so với {compareLabel}
            </Text>
          </View>
        </View>
      </LinearGradient>
    </Animated.View>
  );
};

// ─── RecentRow with staggered animation ──────────────────────────────────────

const AnimatedRecentRow = ({
  tx,
  index,
  isLast,
}: {
  tx: Transaction;
  index: number;
  isLast: boolean;
}) => {
  const slideAnim = useRef(new Animated.Value(30)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    slideAnim.setValue(30);
    fadeAnim.setValue(0);
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 380,
        delay: index * 80,
        easing: Easing.out(Easing.back(1.2)),
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 320,
        delay: index * 80,
        useNativeDriver: true,
      }),
    ]).start();
  }, [tx.id]);

  const category = getCategoryById(tx.categoryId);
  const amountColor = tx.type === 'income' ? Colors.income : Colors.expense;

  return (
    <Animated.View style={{ opacity: fadeAnim, transform: [{ translateX: slideAnim }] }}>
      <View style={styles.recentRow}>
        <View style={[styles.recentIconWrap, { backgroundColor: `${category.color}20` }]}>
          <MaterialCommunityIcons name={category.icon as never} size={16} color={category.color} />
        </View>
        <View style={styles.recentContent}>
          <Text style={styles.recentTitle} numberOfLines={1}>
            {tx.note || tx.categoryName}
          </Text>
          <Text style={styles.recentSub}>{dayjs(tx.date).format('DD/MM/YYYY')}</Text>
        </View>
        <Text style={[styles.recentAmount, { color: amountColor }]}>
          {tx.type === 'income' ? '+' : '-'}
          {formatCurrencyFull(tx.amount)}
        </Text>
      </View>
      {!isLast && <View style={styles.recentDivider} />}
    </Animated.View>
  );
};

// ─── CategoryBarChart ─────────────────────────────────────────────────────────
// Custom animated horizontal bar chart replacing pie chart

type ExpenseSlice = { x: string; y: number; color: string };

const BAR_HEIGHT = 10;
const BAR_GAP = 20;

const CategoryBarItem = ({
  item,
  total,
  maxValue,
  delay,
  chartWidth,
}: {
  item: ExpenseSlice;
  total: number;
  maxValue: number;
  delay: number;
  chartWidth: number;
}) => {
  const percent = total > 0 ? Math.round((item.y / total) * 100) : 0;
  const barMaxWidth = chartWidth;

  // Bar width animation
  const widthAnim = useRef(new Animated.Value(0)).current;
  // Row fade + slide
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(18)).current;

  useEffect(() => {
    widthAnim.setValue(0);
    fadeAnim.setValue(0);
    slideAnim.setValue(18);

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 340,
        delay,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 360,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(widthAnim, {
        toValue: maxValue > 0 ? item.y / maxValue : 0,
        duration: 650,
        delay: delay + 80,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }),
    ]).start();
  }, [item.y, maxValue]);

  const animatedBarWidth = widthAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, barMaxWidth],
  });

  return (
    <Animated.View
      style={{
        opacity: fadeAnim,
        transform: [{ translateY: slideAnim }],
        marginBottom: BAR_GAP,
      }}
    >
      {/* Label row */}
      <View style={barStyles.labelRow}>
        <View style={[barStyles.dot, { backgroundColor: item.color }]} />
        <Text style={barStyles.categoryName} numberOfLines={1}>{item.x}</Text>
        <Text style={barStyles.percentText}>{percent}%</Text>
        <Text style={barStyles.amountText}>{formatCurrencyFull(item.y)}</Text>
      </View>

      {/* Track + animated fill */}
      <View style={[barStyles.track, { width: barMaxWidth }]}>
        <Animated.View
          style={[
            barStyles.fill,
            {
              backgroundColor: item.color,
              width: animatedBarWidth,
            },
          ]}
        />
      </View>
    </Animated.View>
  );
};

const CategoryBarChart = ({
  slices,
  containerWidth,
  emptyMessage,
}: {
  slices: ExpenseSlice[];
  containerWidth: number;
  emptyMessage?: string;
}) => {
  const total = slices.reduce((s, i) => s + i.y, 0);
  const maxValue = slices.length > 0 ? Math.max(...slices.map((i) => i.y)) : 1;

  if (slices.length === 0) {
    return <Text style={styles.emptyText}>{emptyMessage ?? 'Chưa có dữ liệu trong kỳ này'}</Text>;
  }

  return (
    <View style={{ paddingTop: Spacing.xs }}>
      {slices.map((item, idx) => (
        <CategoryBarItem
          key={item.x}
          item={item}
          total={total}
          maxValue={maxValue}
          delay={idx * 70}
          chartWidth={containerWidth}
        />
      ))}
    </View>
  );
};

const barStyles = StyleSheet.create({
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 7,
    flexShrink: 0,
  },
  categoryName: {
    ...Typography.small,
    color: Colors.text.primary,
    flex: 1,
    marginRight: 6,
  },
  percentText: {
    ...Typography.smallBold,
    color: Colors.text.secondary,
    marginRight: 8,
    minWidth: 32,
    textAlign: 'right',
  },
  amountText: {
    ...Typography.smallBold,
    color: Colors.text.primary,
    minWidth: 80,
    textAlign: 'right',
  },
  track: {
    height: BAR_HEIGHT,
    borderRadius: BAR_HEIGHT / 2,
    backgroundColor: '#F1F5F9',
    overflow: 'hidden',
  },
  fill: {
    height: BAR_HEIGHT,
    borderRadius: BAR_HEIGHT / 2,
  },
});

// ─── PeriodChip with press scale ─────────────────────────────────────────────

const PeriodChip = ({
  item,
  active,
  onPress,
}: {
  item: { key: ReportPeriod; label: string };
  active: boolean;
  onPress: () => void;
}) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.88,
        duration: 80,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
        speed: 20,
        bounciness: 10,
      }),
    ]).start();
    onPress();
  };

  return (
    <Animated.View style={[{ flex: 1, transform: [{ scale: scaleAnim }] }]}>
      <TouchableOpacity
        style={[styles.periodChip, active && styles.periodChipActive]}
        onPress={handlePress}
        activeOpacity={0.9}
      >
        <Text style={[styles.periodText, active && styles.periodTextActive]}>{item.label}</Text>
      </TouchableOpacity>
    </Animated.View>
  );
};

// ─── Main Screen ──────────────────────────────────────────────────────────────

export const ReportsScreen: React.FC = () => {
  const [period, setPeriod] = useState<ReportPeriod>('month');
  const [baseDate, setBaseDate] = useState(dayjs());
  const navigation = useNavigation<any>();
  const { transactions } = useTransactions();

  const today = dayjs();
  const stats = useMemo(
    () => buildReportStatistics(transactions, period, baseDate),
    [transactions, period, baseDate]
  );

  const totalExpense = stats.expensePie.reduce((sum, item) => sum + item.y, 0);
  const trendLabels = stats.trend.map((item) => item.label);
  const trendIncomeData = stats.trend.map((item) => item.income);
  const trendExpenseData = stats.trend.map((item) => item.expense);

  const recentTransactions = useMemo(
    () => [...transactions].sort((a, b) => b.timestamp - a.timestamp).slice(0, RECENT_ITEMS_LIMIT),
    [transactions]
  );

  const chartConfig = {
    backgroundGradientFrom: Colors.bg.secondary,
    backgroundGradientTo: Colors.bg.secondary,
    color: (opacity = 1) => `rgba(59, 130, 246, ${opacity})`,
    labelColor: (opacity = 1) => `rgba(85, 105, 135, ${opacity})`,
    decimalPlaces: 0,
    propsForBackgroundLines: {
      stroke: Colors.border.default,
      strokeDasharray: '4,4',
    },
    propsForLabels: { fontSize: 10 },
    propsForDots: { r: '3', strokeWidth: '1' },
  };

  const compareLabel = REPORT_PREVIOUS_PERIOD_LABEL[period];
  const periodLabel = getPeriodLabel(baseDate, period);

  const canGoNext = (() => {
    const nextDate = baseDate.add(1, period);
    const nextStart = nextDate.startOf(period);
    const currentStart = today.startOf(period);
    return nextStart.isBefore(currentStart) || nextStart.isSame(currentStart);
  })();

  // Chart card fade-in
  const chartFade = useRef(new Animated.Value(0)).current;
  const chartSlide = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    // Chart cards slide in
    chartFade.setValue(0);
    chartSlide.setValue(20);
    Animated.parallel([
      Animated.timing(chartFade, {
        toValue: 1,
        duration: 500,
        delay: 150,
        useNativeDriver: true,
      }),
      Animated.timing(chartSlide, {
        toValue: 0,
        duration: 440,
        delay: 150,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [period, baseDate, stats.expensePie.length, stats.incomePie.length]);

  const chartCardStyle = {
    opacity: chartFade,
    transform: [{ translateY: chartSlide }],
  };

  const goPrevPeriod = () => setBaseDate(baseDate.subtract(1, period));
  const goNextPeriod = () => { if (canGoNext) setBaseDate(baseDate.add(1, period)); };
  const handleChangePeriod = (newPeriod: ReportPeriod) => {
    setPeriod(newPeriod);
    setBaseDate(today);
  };
  const handleSeeMoreRecent = () => navigation.navigate('Home');

  return (
    <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Thống kê</Text>

        {/* Period chips */}
        <View style={styles.periodRow}>
          {REPORT_PERIOD_OPTIONS.map((item) => (
            <PeriodChip
              key={item.key}
              item={item}
              active={period === item.key}
              onPress={() => handleChangePeriod(item.key)}
            />
          ))}
        </View>

        {/* Period date nav */}
        <View style={styles.periodDateRow}>
          <TouchableOpacity style={styles.dateArrowBtn} onPress={goPrevPeriod} activeOpacity={0.7}>
            <MaterialCommunityIcons name="chevron-left" size={24} color={Colors.brand.purple} />
          </TouchableOpacity>
          <Text style={styles.periodDateLabel}>{periodLabel}</Text>
          <TouchableOpacity
            style={[styles.dateArrowBtn, !canGoNext && styles.dateArrowBtnDisabled]}
            onPress={goNextPeriod}
            disabled={!canGoNext}
            activeOpacity={canGoNext ? 0.7 : 1}
          >
            <MaterialCommunityIcons
              name="chevron-right"
              size={24}
              color={canGoNext ? Colors.brand.purple : Colors.text.disabled}
            />
          </TouchableOpacity>
        </View>

        {/* Net card with pulse */}
        <NetCard
          current={stats.comparison.current}
          previous={stats.comparison.previous}
          compareLabel={compareLabel}
        />

        {/* Summary cards with stagger */}
        <View style={styles.summaryRow}>
          <SummaryCard
            title="Thu nhập"
            value={stats.comparison.current.income}
            delta={stats.comparison.incomeDelta}
            color={Colors.income}
            icon="arrow-down-circle"
            positiveIsGood
            delay={0}
          />
          <SummaryCard
            title="Chi tiêu"
            value={stats.comparison.current.expense}
            delta={stats.comparison.expenseDelta}
            color={Colors.expense}
            icon="arrow-up-circle"
            positiveIsGood={false}
            delay={80}
          />
        </View>

        {/* Category bar chart card */}
        <Animated.View style={[styles.chartCard, chartCardStyle]}>
          <Text style={styles.chartTitle}>Cơ cấu chi tiêu theo danh mục</Text>
          <CategoryBarChart
            slices={stats.expensePie}
            containerWidth={TREND_CHART_WIDTH}
            emptyMessage="Chưa có dữ liệu chi tiêu trong kỳ này"
          />
        </Animated.View>

        <Animated.View style={[styles.chartCard, chartCardStyle]}>
          <Text style={styles.chartTitle}>Cơ cấu thu nhập theo danh mục</Text>
          <CategoryBarChart
            slices={stats.incomePie}
            containerWidth={TREND_CHART_WIDTH}
            emptyMessage="Chưa có dữ liệu thu nhập trong kỳ này"
          />
        </Animated.View>

        {/* Trend chart card */}
        <Animated.View style={[styles.chartCard, chartCardStyle]}>
          <Text style={styles.chartTitle}>Xu hướng thu chi</Text>
          <View style={styles.trendLegendRow}>
            <View style={styles.trendLegendItem}>
              <View style={[styles.legendDot, { backgroundColor: Colors.income }]} />
              <Text style={styles.legendLabel}>Thu nhập</Text>
            </View>
            <View style={styles.trendLegendItem}>
              <View style={[styles.legendDot, { backgroundColor: Colors.expense }]} />
              <Text style={styles.legendLabel}>Chi tiêu</Text>
            </View>
          </View>

          {trendLabels.length > 0 ? (
            <LineChart
              width={TREND_CHART_WIDTH}
              height={200}
              data={{
                labels: trendLabels,
                datasets: [
                  { data: trendIncomeData, color: () => Colors.income, strokeWidth: 2 },
                  { data: trendExpenseData, color: () => Colors.expense, strokeWidth: 2 },
                ],
              }}
              chartConfig={chartConfig}
              withInnerLines
              withOuterLines={false}
              withShadow={false}
              bezier
              fromZero
              yLabelsOffset={8}
              formatYLabel={(value) => formatCurrency(Number(value))}
              style={styles.lineChart}
            />
          ) : (
            <Text style={styles.emptyText}>Chưa có dữ liệu xu hướng</Text>
          )}
        </Animated.View>

        {/* Recent transactions */}
        <Animated.View style={[styles.chartCard, chartCardStyle]}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.chartTitle}>Gần đây</Text>
            {recentTransactions.length >= RECENT_ITEMS_LIMIT && (
              <TouchableOpacity onPress={handleSeeMoreRecent} activeOpacity={0.7}>
                <Text style={styles.seeMoreText}>Xem thêm</Text>
              </TouchableOpacity>
            )}
          </View>
          {recentTransactions.length === 0 ? (
            <Text style={styles.emptyText}>Chưa có giao dịch gần đây</Text>
          ) : (
            recentTransactions.map((tx: Transaction, index) => (
              <AnimatedRecentRow
                key={tx.id}
                tx={tx}
                index={index}
                isLast={index === recentTransactions.length - 1}
              />
            ))
          )}
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
};

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F3F4F6' },
  content: { padding: Spacing.md, paddingBottom: 120, gap: Spacing.sm },
  title: { ...Typography.h2, color: Colors.text.primary, marginBottom: Spacing.xs },

  summaryRow: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.xs },

  periodRow: { flexDirection: 'row', gap: Spacing.xs, marginBottom: Spacing.xs },
  periodChip: {
    backgroundColor: '#E5E7EB',
    borderRadius: BorderRadius.md,
    paddingVertical: 10,
    alignItems: 'center',
  },
  periodChipActive: {
    backgroundColor: '#5B8DFF',
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 5,
  },
  periodText: { ...Typography.smallBold, color: '#4B5563' },
  periodTextActive: { color: '#FFFFFF' },

  periodDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.bg.secondary,
    borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border.default,
    marginBottom: Spacing.xs,
  },
  dateArrowBtn: { padding: Spacing.xs, justifyContent: 'center', alignItems: 'center' },
  dateArrowBtnDisabled: { opacity: 0.5 },
  periodDateLabel: {
    ...Typography.bodyBold,
    color: Colors.text.primary,
    textAlign: 'center',
    flex: 1,
    marginHorizontal: Spacing.sm,
  },

  summaryCard: {
    width: MINI_CARD_WIDTH,
    backgroundColor: '#FFFFFF',
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.sm,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    minHeight: 90,
  },
  summaryTop: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 },
  cardIconBg: {
    width: 24,
    height: 24,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardLabel: { ...Typography.smallBold, color: Colors.text.secondary },
  cardAmount: { ...Typography.bodyBold, fontSize: 16, marginBottom: 6 },
  cardDelta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cardDeltaText: { ...Typography.xs, fontWeight: '700', flexShrink: 1 },

  netCard: { borderRadius: BorderRadius.lg, padding: Spacing.md },
  netTop: { marginBottom: Spacing.xs },
  netLabel: { ...Typography.small, color: 'rgba(255,255,255,0.85)', fontWeight: '600' },
  netBottom: { marginTop: Spacing.sm },
  deltaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    alignSelf: 'flex-start',
  },
  deltaTextWhite: { color: 'white', ...Typography.xs, fontWeight: '700', marginLeft: 6 },
  netValue: { ...Typography.h1, color: 'white' },

  chartCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
  },
  chartTitle: {
    ...Typography.bodyBold,
    color: Colors.text.primary,
    marginBottom: Spacing.sm,
    paddingHorizontal: Spacing.xs,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
    paddingHorizontal: Spacing.xs,
  },
  seeMoreText: { ...Typography.smallBold, color: Colors.brand.purple },

  trendLegendRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    paddingHorizontal: Spacing.xs,
    marginBottom: Spacing.sm,
  },
  trendLegendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendLabel: {
    ...Typography.small,
    color: Colors.text.secondary,
  },
  lineChart: { borderRadius: BorderRadius.md, marginRight: Spacing.xs },

  recentRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  recentIconWrap: {
    width: 28,
    height: 28,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  recentContent: { flex: 1 },
  recentTitle: { ...Typography.smallBold, color: Colors.text.primary },
  recentSub: { ...Typography.xs, color: Colors.text.secondary, marginTop: 2 },
  recentAmount: { ...Typography.smallBold },
  recentDivider: { height: 1, backgroundColor: '#F1F5F9' },

  emptyText: {
    ...Typography.body,
    color: Colors.text.secondary,
    textAlign: 'center',
    paddingVertical: Spacing.lg,
  },
});
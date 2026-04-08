// ============================================================
// SPENDLY - FamilyStatsView Component
// Balance overview + personal summary + by-member + by-category
// ============================================================
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { BorderRadius, Colors, Spacing, Typography } from '../../../constants/colors';
import { formatCurrencyFull } from '../../../utils/formatters';
import type { FamilyStats } from '../../../types';

interface Props {
  stats: FamilyStats;
  currentUserName: string;
}

export const FamilyStatsView: React.FC<Props> = ({ stats, currentUserName }) => {
  const hasData = stats.totalIncome > 0 || stats.totalExpense > 0;

  if (!hasData) {
    return (
      <View style={s.empty}>
        <MaterialCommunityIcons name="chart-bar" size={52} color={Colors.border.default} />
        <Text style={s.emptyTitle}>Chưa có dữ liệu thống kê</Text>
        <Text style={s.emptyDesc}>Thêm giao dịch để xem thống kê nhóm</Text>
      </View>
    );
  }

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
      {/* Balance card */}
      <LinearGradient
        colors={['#7C3AED', '#3B82F6']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={s.balanceCard}
      >
        <Text style={s.balLabel}>Số dư quỹ nhóm</Text>
        <Text style={s.balValue}>{formatCurrencyFull(stats.balance)}</Text>
        <View style={s.balRow}>
          <View style={s.balStat}>
            <MaterialCommunityIcons name="arrow-down-circle" size={14} color="rgba(255,255,255,0.7)" />
            <Text style={s.balStatLabel}>Tổng thu</Text>
            <Text style={[s.balStatVal, { color: '#4ADE80' }]}>
              +{formatCurrencyFull(stats.totalIncome)}
            </Text>
          </View>
          <View style={s.balDivider} />
          <View style={s.balStat}>
            <MaterialCommunityIcons name="arrow-up-circle" size={14} color="rgba(255,255,255,0.7)" />
            <Text style={s.balStatLabel}>Tổng chi</Text>
            <Text style={[s.balStatVal, { color: '#F87171' }]}>
              −{formatCurrencyFull(stats.totalExpense)}
            </Text>
          </View>
        </View>
      </LinearGradient>

      {/* My spending card */}
      <View style={s.myCard}>
        <View style={s.myCardLeft}>
          <MaterialCommunityIcons name="account-cash" size={22} color={Colors.brand.purple} />
          <View>
            <Text style={s.myCardTitle}>Chi tiêu của tôi</Text>
            <Text style={s.myCardSub}>% đóng góp thu nhập</Text>
          </View>
        </View>
        <View style={s.myCardRight}>
          <Text style={s.myExpense}>−{formatCurrencyFull(stats.myExpense)}</Text>
          <Text style={s.myPercent}>{stats.myIncomePercent}% thu nhập</Text>
        </View>
      </View>

      {/* Per-member Expense */}
      {stats.byMember.length > 0 && stats.totalExpense > 0 && (
        <>
          <Text style={s.sectionTitle}>Chi tiêu theo thành viên</Text>
          {stats.byMember.filter(m => m.expense > 0).map((m) => {
            const pct = stats.totalExpense > 0
              ? Math.round((m.expense / stats.totalExpense) * 100)
              : 0;
            return (
              <View key={`exp-${m.userId}`} style={s.memberRow}>
                <View style={s.memberBarTop}>
                  <Text style={s.memberName}>{m.userName}</Text>
                  <Text style={s.memberExp}>
                    −{formatCurrencyFull(m.expense)}
                  </Text>
                </View>
                <View style={s.barBg}>
                  <View style={[s.barFill, { width: `${pct}%`, backgroundColor: Colors.expense }]} />
                </View>
                <Text style={s.memberPct}>{pct}% tổng chi</Text>
              </View>
            );
          })}
        </>
      )}

      {/* Per-member Income */}
      {stats.byMember.length > 0 && stats.totalIncome > 0 && (
        <>
          <Text style={[s.sectionTitle, { marginTop: 24 }]}>Đóng góp theo thành viên</Text>
          {stats.byMember.filter(m => m.income > 0).map((m) => {
            const pct = stats.totalIncome > 0
              ? Math.round((m.income / stats.totalIncome) * 100)
              : 0;
            return (
              <View key={`inc-${m.userId}`} style={s.memberRow}>
                <View style={s.memberBarTop}>
                  <Text style={s.memberName}>{m.userName}</Text>
                  <Text style={[s.memberExp, { color: Colors.income }]}>
                    +{formatCurrencyFull(m.income)}
                  </Text>
                </View>
                <View style={s.barBg}>
                  <View style={[s.barFill, { width: `${pct}%`, backgroundColor: Colors.income }]} />
                </View>
                <Text style={s.memberPct}>{pct}% tổng nạp</Text>
              </View>
            );
          })}
        </>
      )}

      {/* By category */}
      {stats.byCategory.length > 0 && (
        <>
          <Text style={[s.sectionTitle, { marginTop: 20 }]}>Chi tiêu theo danh mục</Text>
          {stats.byCategory.map((c) => (
            <View key={c.category} style={s.catRow}>
              <View style={s.catLeft}>
                <Text style={s.catName}>{c.category}</Text>
                <Text style={s.catAmt}>−{formatCurrencyFull(c.amount)}</Text>
              </View>
              <View style={s.catBarBg}>
                <View style={[s.catBarFill, { width: `${c.percent}%` }]} />
              </View>
              <Text style={s.catPct}>{c.percent}%</Text>
            </View>
          ))}
        </>
      )}
    </ScrollView>
  );
};

const s = StyleSheet.create({
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 },
  emptyTitle: { ...Typography.h3, color: Colors.text.primary, marginTop: 16, marginBottom: 8 },
  emptyDesc: { fontSize: 13, color: Colors.text.secondary, textAlign: 'center' },

  balanceCard: {
    borderRadius: BorderRadius.xl,
    padding: 20,
    marginBottom: 14,
  },
  balLabel: { color: 'rgba(255,255,255,0.7)', fontSize: 12, marginBottom: 4 },
  balValue: { color: '#FFF', fontSize: 32, fontWeight: '800', marginBottom: 16 },
  balRow: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.2)',
    paddingTop: 14,
    gap: 16,
  },
  balStat: { flex: 1, gap: 4 },
  balStatLabel: { color: 'rgba(255,255,255,0.65)', fontSize: 11 },
  balStatVal: { fontSize: 14, fontWeight: '700' },
  balDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.2)' },

  myCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: `${Colors.brand.purple}10`,
    borderRadius: BorderRadius.lg,
    padding: 14,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: `${Colors.brand.purple}25`,
  },
  myCardLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  myCardTitle: { fontSize: 13, fontWeight: '700', color: Colors.text.primary },
  myCardSub: { fontSize: 11, color: Colors.text.secondary, marginTop: 2 },
  myCardRight: { alignItems: 'flex-end' },
  myExpense: { fontSize: 15, fontWeight: '800', color: Colors.expense },
  myPercent: { fontSize: 11, color: Colors.brand.purple, marginTop: 2 },

  sectionTitle: {
    ...Typography.smallBold,
    color: Colors.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
    marginBottom: 12,
  },
  memberRow: { marginBottom: 14 },
  memberBar: {},
  memberBarTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  memberName: { fontSize: 13, fontWeight: '600', color: Colors.text.primary },
  memberExp: { fontSize: 13, fontWeight: '700', color: Colors.expense },
  barBg: { height: 8, backgroundColor: Colors.bg.secondary, borderRadius: 4, overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: Colors.brand.purple, borderRadius: 4 },
  memberPct: { fontSize: 10, color: Colors.text.hint, marginTop: 3 },

  catRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  catLeft: { width: 110 },
  catName: { fontSize: 12, color: Colors.text.primary, fontWeight: '600' },
  catAmt: { fontSize: 11, color: Colors.expense },
  catBarBg: { flex: 1, height: 7, backgroundColor: Colors.bg.secondary, borderRadius: 4, overflow: 'hidden' },
  catBarFill: { height: '100%', backgroundColor: Colors.brand.blue, borderRadius: 4 },
  catPct: { width: 34, fontSize: 11, color: Colors.text.hint, textAlign: 'right' },
});

// ============================================================
// SPENDLY - AddTransactionModal
// Two-mode modal: Expense (Chi tiêu) ↔ Income/Contribute (Đóng góp)
// Supports both CREATE and EDIT mode via editTransaction prop
// ============================================================
import { MaterialCommunityIcons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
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
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { FAMILY_CATEGORIES } from '../../../services/familyService';
import { BorderRadius, Colors, Spacing, Typography } from '../../../constants/colors';
import { formatAmountInput, formatCurrencyFull, parseAmount } from '../../../utils/formatters';
import type { FamilyTransaction } from '../../../types';
import dayjs from 'dayjs';

type TxType = 'expense' | 'income';

interface Props {
  visible: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    type: TxType;
    amount: number;
    category: string;
    note: string;
    date: string;
    month: string;
  }) => Promise<void>;
  initialType?: TxType;
  currentBalance: number;
  /** Pass a transaction to enter EDIT mode */
  editTransaction?: FamilyTransaction | null;
}

export const AddTransactionModal: React.FC<Props> = ({
  visible,
  onClose,
  onSubmit,
  initialType = 'expense',
  currentBalance,
  editTransaction,
}) => {
  const [type, setType] = useState<TxType>(initialType);
  const [amountRaw, setAmountRaw] = useState('');
  const [category, setCategory] = useState('');
  const [note, setNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isEdit = !!editTransaction;

  useEffect(() => {
    if (visible) {
      if (editTransaction) {
        // EDIT mode: pre-fill with existing values
        setType(editTransaction.type);
        setAmountRaw(editTransaction.amount.toLocaleString('vi-VN'));
        setCategory(editTransaction.category);
        setNote(editTransaction.note || '');
      } else {
        // CREATE mode: reset
        setType(initialType);
        setAmountRaw('');
        setCategory('');
        setNote('');
      }
      setError('');
    }
  }, [visible, initialType, editTransaction]);

  const filteredCats = FAMILY_CATEGORIES.filter((c) =>
    type === 'expense'
      ? !['salary', 'contribution'].includes(c.id)
      : ['salary', 'contribution', 'other'].includes(c.id)
  );

  const handleSubmit = async () => {
    const amount = parseAmount(amountRaw);
    if (!amount || amount <= 0) { setError('Nhập số tiền hợp lệ'); return; }
    // When editing an expense, the old amount is "returned" to the balance
    // so available = currentBalance + oldExpenseAmount
    if (type === 'expense') {
      const oldExpenseReturn = isEdit && editTransaction?.type === 'expense'
        ? editTransaction.amount
        : 0;
      const available = currentBalance + oldExpenseReturn;
      if (amount > available) {
        setError(`Quỹ nhóm không đủ. Số dư khả dụng: ${formatCurrencyFull(available)}`);
        return;
      }
    }
    if (!category) { setError('Chọn danh mục'); return; }
    setError('');
    setLoading(true);
    try {
      const now = dayjs();
      await onSubmit({
        type,
        amount,
        category,
        note: note.trim(),
        date: now.format('YYYY-MM-DD'),
        month: now.format('YYYY-MM'),
      });
      onClose();
    } catch (e: any) {
      setError(e.message || 'Có lỗi xảy ra');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={s.backdrop} onPress={onClose}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1, justifyContent: 'flex-end' }}
        >
          <Pressable style={s.sheet} onPress={(e) => e.stopPropagation()}>
            {/* Drag handle */}
            <View style={s.handle} />

            {/* Type toggle */}
            <View style={s.typeRow}>
              <TouchableOpacity
                style={[s.typeBtn, type === 'expense' && s.typeBtnExpense]}
                onPress={() => { setType('expense'); setCategory(''); }}
              >
                <MaterialCommunityIcons
                  name="minus-circle"
                  size={16}
                  color={type === 'expense' ? '#FFF' : Colors.text.secondary}
                />
                <Text style={[s.typeBtnText, type === 'expense' && { color: '#FFF' }]}>
                  Chi tiêu
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.typeBtn, type === 'income' && s.typeBtnIncome]}
                onPress={() => { setType('income'); setCategory(''); }}
              >
                <MaterialCommunityIcons
                  name="plus-circle"
                  size={16}
                  color={type === 'income' ? '#FFF' : Colors.text.secondary}
                />
                <Text style={[s.typeBtnText, type === 'income' && { color: '#FFF' }]}>
                  Đóng góp
                </Text>
              </TouchableOpacity>
            </View>

            {/* Balance info banner (expense mode only) */}
            {type === 'expense' && (
              <View style={[s.balanceBanner, currentBalance <= 0 && s.balanceBannerDanger]}>
                <MaterialCommunityIcons
                  name={currentBalance > 0 ? 'wallet' : 'alert-circle'}
                  size={16}
                  color={currentBalance > 0 ? '#059669' : '#DC2626'}
                />
                <Text style={[s.balanceBannerText, currentBalance <= 0 && { color: '#DC2626' }]}>
                  Số dư quỹ: <Text style={s.balanceBannerAmount}>{formatCurrencyFull(currentBalance)}</Text>
                </Text>
              </View>
            )}

            {/* Amount */}
            <View style={s.amountBox}>
              <Text style={s.amountPrefix}>{type === 'expense' ? '−' : '+'}</Text>
              <TextInput
                style={s.amountInput}
                value={amountRaw}
                onChangeText={(v) => setAmountRaw(formatAmountInput(v))}
                placeholder="0"
                placeholderTextColor={Colors.text.hint}
                keyboardType="numeric"
                autoFocus
              />
              <Text style={s.amountSuffix}>₫</Text>
            </View>

            {/* Category grid */}
            <Text style={s.sectionLabel}>Danh mục</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.catScroll}>
              {filteredCats.map((cat) => (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    s.catChip,
                    category === cat.label && { borderColor: cat.color, backgroundColor: `${cat.color}18` },
                  ]}
                  onPress={() => setCategory(cat.label)}
                >
                  <MaterialCommunityIcons
                    name={cat.icon as any}
                    size={18}
                    color={category === cat.label ? cat.color : Colors.text.secondary}
                  />
                  <Text style={[s.catLabel, category === cat.label && { color: cat.color }]}>
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Note */}
            <TextInput
              style={s.noteInput}
              placeholder="Ghi chú (tùy chọn)..."
              placeholderTextColor={Colors.text.hint}
              value={note}
              onChangeText={setNote}
              returnKeyType="done"
            />

            {!!error && <Text style={s.error}>{error}</Text>}

            {/* Submit */}
            <TouchableOpacity
              style={s.submitWrap}
              onPress={handleSubmit}
              disabled={loading}
              activeOpacity={0.85}
            >
              <LinearGradient
                colors={type === 'expense' ? ['#EF4444', '#F97316'] : ['#10B981', '#06B6D4']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={s.submitGrad}
              >
                {loading
                  ? <ActivityIndicator color="#FFF" />
                  : <Text style={s.submitText}>
                      {isEdit
                        ? 'Cập nhật giao dịch'
                        : type === 'expense' ? 'Ghi chi tiêu' : 'Ghi đóng góp'
                      }
                    </Text>
                }
              </LinearGradient>
            </TouchableOpacity>
          </Pressable>
        </KeyboardAvoidingView>
      </Pressable>
    </Modal>
  );
};

const s = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)' },
  sheet: {
    backgroundColor: '#FFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.bg.tertiary,
    alignSelf: 'center',
    marginBottom: 16,
  },
  typeRow: {
    flexDirection: 'row',
    backgroundColor: Colors.bg.secondary,
    borderRadius: BorderRadius.full,
    padding: 4,
    marginBottom: 20,
    gap: 4,
  },
  typeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: BorderRadius.full,
  },
  typeBtnExpense: { backgroundColor: '#EF4444' },
  typeBtnIncome: { backgroundColor: '#10B981' },
  typeBtnText: { fontSize: 14, fontWeight: '600', color: Colors.text.secondary },
  amountBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: Colors.border.focus,
    marginBottom: 20,
    paddingBottom: 8,
  },
  amountPrefix: { fontSize: 32, fontWeight: '300', color: Colors.text.secondary, marginRight: 6 },
  amountInput: { flex: 1, fontSize: 36, fontWeight: '700', color: Colors.text.primary },
  amountSuffix: { fontSize: 18, color: Colors.text.secondary },
  sectionLabel: { ...Typography.xs, color: Colors.text.secondary, marginBottom: 10, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase' },
  catScroll: { marginBottom: 16 },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: BorderRadius.full,
    borderWidth: 1.5,
    borderColor: Colors.border.default,
    marginRight: 8,
    backgroundColor: Colors.bg.secondary,
  },
  catLabel: { fontSize: 12, fontWeight: '600', color: Colors.text.secondary },
  noteInput: {
    backgroundColor: Colors.bg.secondary,
    borderRadius: BorderRadius.md,
    padding: 14,
    fontSize: 14,
    color: Colors.text.primary,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border.default,
  },
  error: { color: Colors.error, fontSize: 12, marginBottom: 8, textAlign: 'center' },
  balanceBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#ECFDF5',
    borderRadius: BorderRadius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  balanceBannerDanger: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  balanceBannerText: { fontSize: 13, color: '#059669' },
  balanceBannerAmount: { fontWeight: '800' },
  submitWrap: { borderRadius: BorderRadius.full, overflow: 'hidden' },
  submitGrad: { paddingVertical: 15, alignItems: 'center' },
  submitText: { color: '#FFF', fontSize: 15, fontWeight: '700' },
});

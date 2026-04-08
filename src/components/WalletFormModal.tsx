import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import React from 'react';
import { Modal, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { BorderRadius, Colors, Spacing, Typography } from '../constants/colors';
import { WalletType } from '../types';

export type WalletFormState = {
  id?: string;
  name: string;
  type: WalletType;
  balance: string;
  color: string;
};

export const WALLET_TYPE_OPTIONS: {
  label: string;
  value: WalletType;
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
}[] = [
  { label: 'Tiền mặt', value: 'cash', icon: 'cash-multiple' },
  { label: 'Ngân hàng', value: 'bank', icon: 'bank' },
  { label: 'Thẻ tín dụng', value: 'credit-card', icon: 'credit-card-outline' },
  { label: 'Thẻ ghi nợ', value: 'debit-card', icon: 'credit-card-check-outline' },
  { label: 'Tiết kiệm', value: 'saving', icon: 'piggy-bank' },
  { label: 'Ví điện tử', value: 'e-wallet', icon: 'wallet' },
];

const WALLET_TYPE_GROUPS: {
  title: string;
  options: typeof WALLET_TYPE_OPTIONS;
}[] = [
  {
    title: 'Tiền mặt & ngân hàng',
    options: WALLET_TYPE_OPTIONS.filter((item) => item.value === 'cash' || item.value === 'bank'),
  },
  {
    title: 'Thẻ thanh toán',
    options: WALLET_TYPE_OPTIONS.filter(
      (item) => item.value === 'credit-card' || item.value === 'debit-card'
    ),
  },
  {
    title: 'Tích lũy & ví số',
    options: WALLET_TYPE_OPTIONS.filter((item) => item.value === 'saving' || item.value === 'e-wallet'),
  },
];

export const WALLET_COLOR_OPTIONS = [
  Colors.brand.purple,
  Colors.brand.blue,
  Colors.brand.cyan,
  Colors.income,
  Colors.expense,
  '#F59E0B',
];

type WalletFormModalProps = {
  visible: boolean;
  form: WalletFormState;
  onChange: React.Dispatch<React.SetStateAction<WalletFormState>>;
  onClose: () => void;
  onSave: () => void;
};

export const WalletFormModal: React.FC<WalletFormModalProps> = ({
  visible,
  form,
  onChange,
  onClose,
  onSave,
}) => {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <Text style={styles.modalTitle}>{form.id ? 'Cập nhật ví' : 'Tạo ví mới'}</Text>

          <TextInput
            placeholder="Tên ví"
            value={form.name}
            onChangeText={(value) => onChange((prev) => ({ ...prev, name: value }))}
            style={styles.input}
            placeholderTextColor={Colors.text.disabled}
          />

          <TextInput
            placeholder="Số dư ban đầu"
            keyboardType="numeric"
            value={form.balance}
            onChangeText={(value) => onChange((prev) => ({ ...prev, balance: value.replace(/[^0-9]/g, '') }))}
            style={styles.input}
            placeholderTextColor={Colors.text.disabled}
          />

          {WALLET_TYPE_GROUPS.map((group) => (
            <View key={group.title} style={styles.typeGroup}>
              <Text style={styles.typeGroupTitle}>{group.title}</Text>
              <View style={styles.typeRow}>
                {group.options.map((typeOption) => (
                  <TouchableOpacity
                    key={typeOption.value}
                    style={[styles.typeChip, form.type === typeOption.value && styles.typeChipActive]}
                    onPress={() => onChange((prev) => ({ ...prev, type: typeOption.value }))}
                  >
                    <MaterialCommunityIcons
                      name={typeOption.icon}
                      size={16}
                      color={form.type === typeOption.value ? '#fff' : Colors.text.secondary}
                    />
                    <Text style={[styles.typeChipText, form.type === typeOption.value && styles.typeChipTextActive]}>
                      {typeOption.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ))}

          <View style={styles.colorRow}>
            {WALLET_COLOR_OPTIONS.map((color) => (
              <TouchableOpacity
                key={color}
                style={[styles.colorDot, { backgroundColor: color }, form.color === color && styles.colorDotActive]}
                onPress={() => onChange((prev) => ({ ...prev, color }))}
              />
            ))}
          </View>

          <View style={styles.modalActions}>
            <TouchableOpacity style={[styles.modalBtn, styles.cancelBtn]} onPress={onClose}>
              <Text style={styles.cancelText}>Hủy</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.modalBtn, styles.saveBtn]} onPress={onSave}>
              <Text style={styles.saveText}>Lưu</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: Colors.bg.primary,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    padding: Spacing.lg,
    gap: 12,
  },
  modalTitle: { ...Typography.h3, color: Colors.text.primary },
  input: {
    borderWidth: 1,
    borderColor: Colors.border.default,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    ...Typography.body,
    color: Colors.text.primary,
    backgroundColor: Colors.bg.secondary,
  },
  typeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  typeGroup: { gap: 8 },
  typeGroupTitle: { ...Typography.xs, color: Colors.text.secondary, fontWeight: '700' },
  typeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: Colors.border.default,
    borderRadius: BorderRadius.full,
    paddingHorizontal: 10,
    paddingVertical: 7,
    backgroundColor: Colors.bg.secondary,
  },
  typeChipActive: { backgroundColor: Colors.brand.purple, borderColor: Colors.brand.purple },
  typeChipText: { ...Typography.xs, color: Colors.text.secondary },
  typeChipTextActive: { color: '#fff' },
  colorRow: { flexDirection: 'row', gap: 12, marginTop: 2, marginBottom: 4 },
  colorDot: { width: 22, height: 22, borderRadius: 11 },
  colorDotActive: { borderWidth: 2, borderColor: Colors.text.primary },
  modalActions: { flexDirection: 'row', gap: Spacing.sm, marginTop: 6 },
  modalBtn: {
    flex: 1,
    height: 44,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtn: { backgroundColor: Colors.bg.secondary },
  saveBtn: { backgroundColor: Colors.brand.purple },
  cancelText: { ...Typography.bodyBold, color: Colors.text.secondary },
  saveText: { ...Typography.bodyBold, color: '#fff' },
});

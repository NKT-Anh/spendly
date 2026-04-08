import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BorderRadius, Colors, Spacing, Typography } from '../constants/colors';

export type CustomAlertTone = 'info' | 'warning' | 'error' | 'success';

export interface CustomAlertOption {
  text: string;
  style?: 'cancel' | 'default';
  onPress: () => void;
}

export interface CustomAlertModalProps {
  visible: boolean;
  mode: 'notify' | 'confirm' | 'options';
  title: string;
  message: string;
  tone?: CustomAlertTone;
  confirmText?: string;
  cancelText?: string;
  onConfirm?: () => void;
  onCancel?: () => void;
  options?: CustomAlertOption[];
}

const getToneIcon = (tone: CustomAlertTone) => {
  if (tone === 'error') return 'alert-circle';
  if (tone === 'warning') return 'warning';
  if (tone === 'success') return 'checkmark-circle';
  return 'information-circle';
};

const getToneColor = (tone: CustomAlertTone) => {
  if (tone === 'error') return Colors.expense;
  if (tone === 'warning') return '#F59E0B';
  if (tone === 'success') return Colors.income;
  return Colors.brand.purple;
};

export const CustomAlertModal: React.FC<CustomAlertModalProps> = ({
  visible,
  mode,
  title,
  message,
  tone = 'info',
  confirmText = 'OK',
  cancelText = 'Huỷ',
  onConfirm,
  onCancel,
  options,
}) => {
  const toneColor = getToneColor(tone);
  const canCloseOnBackdrop = mode === 'notify';

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <TouchableOpacity
        activeOpacity={1}
        style={styles.overlay}
        onPress={canCloseOnBackdrop ? onCancel : undefined}
      >
        <TouchableOpacity activeOpacity={1} style={styles.card} onPress={(e) => e.stopPropagation()}>
          <View style={styles.header}>
            <View style={[styles.iconWrap, { backgroundColor: toneColor }]}>
              <Ionicons name={getToneIcon(tone) as never} size={18} color="#fff" />
            </View>
            <Text style={styles.title}>{title}</Text>
          </View>

          <Text style={styles.message}>{message}</Text>

          <View style={mode === 'options' ? styles.optionsContainer : styles.actions}>
            {mode === 'options' && options ? (
              options.map((opt, i) => (
                <TouchableOpacity
                  key={i}
                  style={opt.style === 'cancel' ? styles.subSecondaryBtn : [styles.subPrimaryBtn, { backgroundColor: toneColor }]}
                  onPress={() => {
                    opt.onPress();
                    if (onCancel) onCancel(); // Auto-close helper if onCancel is provided to options modal
                  }}
                >
                  <Text style={opt.style === 'cancel' ? styles.secondaryText : styles.primaryText}>{opt.text}</Text>
                </TouchableOpacity>
              ))
            ) : (
              <>
                {mode === 'confirm' && (
                  <TouchableOpacity style={styles.secondaryBtn} onPress={onCancel}>
                    <Text style={styles.secondaryText}>{cancelText}</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: toneColor }]} onPress={onConfirm}>
                  <Text style={styles.primaryText}>{confirmText}</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
  },
  card: {
    backgroundColor: Colors.bg.primary,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: Spacing.sm,
  },
  iconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...Typography.bodyBold,
    color: Colors.text.primary,
    flex: 1,
  },
  message: {
    ...Typography.small,
    color: Colors.text.secondary,
    lineHeight: 20,
    marginBottom: Spacing.md,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  secondaryBtn: {
    height: 38,
    borderRadius: BorderRadius.full,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: Colors.border.default,
    backgroundColor: Colors.bg.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: {
    ...Typography.smallBold,
    color: Colors.text.secondary,
  },
  primaryBtn: {
    height: 38,
    borderRadius: BorderRadius.full,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: {
    ...Typography.smallBold,
    color: '#fff',
  },
  optionsContainer: {
    flexDirection: 'column',
    gap: 8,
  },
  subPrimaryBtn: {
    height: 44,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subSecondaryBtn: {
    height: 44,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border.default,
    backgroundColor: Colors.bg.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

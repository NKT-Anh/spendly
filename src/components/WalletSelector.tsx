// ============================================================
// SPENDLY - WalletSelector (Premium Edition)
// ============================================================
import { MaterialCommunityIcons } from '@expo/vector-icons';
import React, { ComponentProps, useState } from 'react';
import {
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { BorderRadius, Colors, Spacing, Typography } from '../constants/colors';
import { Wallet } from '../types';
import { formatCurrencyFull } from '../utils/formatters';

interface WalletSelectorProps {
  wallets: Wallet[];
  selectedWalletId: string | null;
  onSelect: (walletId: string) => void;
  onCreateWallet?: () => void;
}
type MaterialIconName = ComponentProps<typeof MaterialCommunityIcons>['name'];
// Icon helper với màu sắc động
const WalletIcon: React.FC<{ type: Wallet['type']; color?: string }> = ({ type, color }) => {
  // Ép kiểu cho object map để các value bên trong phải là icon name hợp lệ
  const iconMap: Record<Wallet['type'], MaterialIconName> = {
    cash: 'cash-multiple',
    bank: 'bank',
    'credit-card': 'credit-card-outline',
    'debit-card': 'credit-card-check-outline',
    'e-wallet': 'wallet',
    saving: 'piggy-bank',
  };

  return (
    <MaterialCommunityIcons 
      name={iconMap[type]} 
      size={22} 
      color={color} 
    />
  );
};

export const WalletSelector: React.FC<WalletSelectorProps> = ({
  wallets,
  selectedWalletId,
  onSelect,
  onCreateWallet,
}) => {
  const [showModal, setShowModal] = useState(false);
  const selectedWallet = wallets.find((w) => w.id === selectedWalletId);

  return (
    <View style={styles.container}>
      <Text style={styles.sectionLabel}>Tài khoản thanh toán</Text>
      
      <TouchableOpacity
        style={styles.selectorButton}
        onPress={() => setShowModal(true)}
        activeOpacity={0.6}
      >
        <View style={styles.walletInfo}>
          {selectedWallet ? (
            <>
              <View style={[styles.iconCircle, { backgroundColor: `${selectedWallet.color || Colors.brand.purple}15` }]}>
                <WalletIcon type={selectedWallet.type} color={selectedWallet.color} />
              </View>
              <View style={styles.textContainer}>
                <Text style={styles.walletName}>{selectedWallet.name}</Text>
                <Text style={styles.walletBalance}>
                  Số dư: {formatCurrencyFull(selectedWallet.balance)}
                </Text>
              </View>
            </>
          ) : (
            <Text style={styles.placeholder}>Chọn ví của bạn</Text>
          )}
          <MaterialCommunityIcons name="chevron-down" size={24} color={Colors.text.hint} />
        </View>
      </TouchableOpacity>

      <Modal 
        visible={showModal} 
        transparent 
        animationType="fade" 
        onRequestClose={() => setShowModal(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowModal(false)}>
          <View style={styles.modalContent}>
            {/* Thanh bar nhỏ trên cùng tạo cảm giác Bottom Sheet */}
            <View style={styles.handle} />
            
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Chọn nguồn tiền</Text>
              <View style={styles.modalHeaderActions}>
                {onCreateWallet && (
                  <TouchableOpacity
                    onPress={() => {
                      setShowModal(false);
                      onCreateWallet();
                    }}
                    style={styles.createBtn}
                  >
                    <MaterialCommunityIcons name="plus" size={14} color={Colors.brand.purple} />
                    <Text style={styles.createBtnText}>Tạo ví</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity onPress={() => setShowModal(false)} style={styles.closeBtn}>
                  <MaterialCommunityIcons name="close" size={20} color={Colors.text.secondary} />
                </TouchableOpacity>
              </View>
            </View>

            <ScrollView 
              style={styles.walletList} 
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 40 }}
            >
              {wallets.map((wallet) => {
                const isSelected = selectedWalletId === wallet.id;
                return (
                  <TouchableOpacity
                    key={wallet.id}
                    style={[
                      styles.walletItem,
                      isSelected && { borderColor: wallet.color || Colors.brand.purple, backgroundColor: `${wallet.color || Colors.brand.purple}05` }
                    ]}
                    onPress={() => {
                      onSelect(wallet.id);
                      setShowModal(false);
                    }}
                  >
                    <View style={[styles.itemIconBox, { backgroundColor: `${wallet.color || Colors.brand.purple}15` }]}>
                      <WalletIcon type={wallet.type} color={wallet.color} />
                    </View>
                    
                    <View style={styles.itemMain}>
                      <Text style={[styles.itemName, isSelected && { color: wallet.color || Colors.brand.purple }]}>
                        {wallet.name}
                      </Text>
                      <Text style={styles.itemBalance}>{formatCurrencyFull(wallet.balance)}</Text>
                    </View>

                    {isSelected && (
                      <MaterialCommunityIcons 
                        name="check-circle" 
                        size={24} 
                        color={wallet.color || Colors.brand.purple} 
                      />
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: Spacing.md,
    marginVertical: Spacing.sm,
  },
  sectionLabel: {
    ...Typography.smallBold,
    color: Colors.text.secondary,
    marginBottom: 8,
  },
  selectorButton: {
    backgroundColor: Colors.bg.secondary,
    borderRadius: BorderRadius.xl,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border.default,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 4 },
      android: { elevation: 2 },
    }),
  },
  walletInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textContainer: {
    flex: 1,
  },
  walletName: {
    ...Typography.bodyBold,
    color: Colors.text.primary,
  },
  walletBalance: {
    ...Typography.xs,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  placeholder: {
    ...Typography.body,
    color: Colors.text.hint,
    flex: 1,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)', // Đậm hơn một chút để tập trung vào content
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: Colors.bg.primary,
    borderTopLeftRadius: BorderRadius.xxl,
    borderTopRightRadius: BorderRadius.xxl,
    maxHeight: '75%',
    paddingHorizontal: Spacing.lg,
  },
  handle: {
    width: 40,
    height: 5,
    backgroundColor: Colors.border.default,
    borderRadius: 3,
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalTitle: {
    ...Typography.h3,
    fontWeight: '800',
    color: Colors.text.primary,
  },
  createBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    height: 30,
    borderRadius: BorderRadius.full,
    backgroundColor: `${Colors.brand.purple}10`,
  },
  createBtnText: {
    ...Typography.xs,
    color: Colors.brand.purple,
    fontWeight: '700',
  },
  closeBtn: {
    padding: 4,
    backgroundColor: Colors.bg.tertiary,
    borderRadius: 12,
  },
  walletList: {
    marginBottom: 20,
  },
  walletItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: BorderRadius.xl,
    backgroundColor: Colors.bg.secondary,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  itemIconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  itemMain: {
    flex: 1,
  },
  itemName: {
    ...Typography.bodyBold,
    fontSize: 16,
  },
  itemBalance: {
    ...Typography.smallBold,
    color: Colors.text.secondary,
    marginTop: 2,
  },
});
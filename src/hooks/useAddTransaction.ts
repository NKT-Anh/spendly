// ============================================================
// SPENDLY - useAddTransaction Hook v2
// Dùng AddTransactionForm v2 (categoryId, walletId, walletName)
// ============================================================
import { useEffect, useState } from 'react';
import { AuthStore, useAuthStore } from '../store/authStore';
import { useSettingsStore } from '../store/settingsStore';
import { TransactionStore, useTransactionStore } from '../store/transactionStore';
import { useWalletStore } from '../store/walletStore';
import { AddTransactionForm, TransactionType } from '../types';
import { isFutureDate, parseAmount, todayString } from '../utils/formatters';

const INITIAL_FORM: AddTransactionForm = {
  amount: '',
  type: 'expense',
  categoryId: 'food',
  note: '',
  date: todayString(),
  walletId: '',
  walletName: '',
};

export type AddTxAlertTone = 'info' | 'warning' | 'error' | 'success';

export interface AddTxNotifyPayload {
  title: string;
  message: string;
  tone?: AddTxAlertTone;
}

export interface AddTxConfirmPayload {
  title: string;
  message: string;
  tone?: AddTxAlertTone;
  confirmText?: string;
  cancelText?: string;
}

export const useAddTransaction = (
  onSuccess?: () => void,
  onInsufficientBalance?: (wallet: any) => void,
  onNotify?: (payload: AddTxNotifyPayload) => void,
  onConfirm?: (payload: AddTxConfirmPayload) => Promise<boolean>
) => {
  const [form, setForm] = useState<AddTransactionForm>(INITIAL_FORM);
  const [imageUri, setImageUri] = useState<string | undefined>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const user = useAuthStore((s: AuthStore) => s.user);
  const addTransaction = useTransactionStore((s: TransactionStore) => s.addTransaction);
  const wallets = useWalletStore((s) => s.wallets);
  const selectedWalletId = useWalletStore((s) => s.selectedWalletId);
  const pushAlertsEnabled = useSettingsStore((s) => s.pushAlertsEnabled);
  const budgetAlertThreshold = useSettingsStore((s) => s.budgetAlertThreshold);

  useEffect(() => {
    if (wallets.length === 0) return;

    const activeWallet = wallets.find((w) => w.id === selectedWalletId) || wallets[0];
    setForm((prev) => ({
      ...prev,
      walletId: activeWallet.id,
      walletName: activeWallet.name,
    }));
  }, [wallets, selectedWalletId]);

  const updateField = <K extends keyof AddTransactionForm>(
    key: K,
    value: AddTransactionForm[K]
  ) => setForm((prev) => ({ ...prev, [key]: value }));

  const setType = (type: TransactionType) => {
    setForm((prev) => ({
      ...prev,
      type,
      categoryId: type === 'expense' ? 'food' : 'salary',
    }));
  };

  const validate = (): string | null => {
    const amount = parseAmount(form.amount);
    if (!amount || amount <= 0) return 'Vui lòng nhập số tiền hợp lệ';
    if (!form.walletId) return 'Vui lòng chọn ví thanh toán';
    if (isFutureDate(form.date)) return 'Không thể chọn ngày trong tương lai';
    return null;
  };

  const submit = async () => {
    const error = validate();
    if (error) {
      onNotify?.({ title: 'Lỗi', message: error, tone: 'error' });
      return;
    }
    if (!user) return;

    setIsSubmitting(true);
    try {
      const amount = parseAmount(form.amount);
      const activeWallet = wallets.find((wallet) => wallet.id === form.walletId) || null;

      if (form.type === 'expense' && activeWallet) {
        if (amount > activeWallet.balance) {
          // Call callback instead of just returning - let the screen handle it
          onInsufficientBalance?.(activeWallet);
          return;
        } else if (pushAlertsEnabled && activeWallet.balance > 0) {
          const thresholdAmount = activeWallet.balance * budgetAlertThreshold;
          if (amount >= thresholdAmount) {
            const thresholdPercent = Math.round(budgetAlertThreshold * 100);
            const spendPercent = Math.round((amount / activeWallet.balance) * 100);
            const proceed = onConfirm
              ? await onConfirm({
                  title: 'Cảnh báo vượt ngưỡng chi tiêu',
                  message: `Giao dịch này đang chiếm khoảng ${spendPercent}% số dư ví. Ngưỡng cảnh báo hiện tại là ${thresholdPercent}%. Bạn muốn tiếp tục?`,
                  tone: 'warning',
                  confirmText: 'Tiếp tục',
                  cancelText: 'Hủy',
                })
              : true;
            if (!proceed) return;
          }
        }
      }

      await addTransaction(user.id, { ...form, amount }, imageUri);
      setForm({ ...INITIAL_FORM, date: todayString() });
      setImageUri(undefined);
      onSuccess?.();
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Có lỗi xảy ra';
      onNotify?.({ title: 'Thêm thất bại', message, tone: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const reset = () => {
    setForm({ ...INITIAL_FORM, date: todayString() });
    setImageUri(undefined);
  };

  return {
    form,
    imageUri,
    isSubmitting,
    updateField,
    setType,
    setImageUri,
    submit,
    reset,
  };
};

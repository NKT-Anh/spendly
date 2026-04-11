// ============================================================
// SPENDLY - Transaction Service v3 (Premium & Wallet Sync)
// ============================================================
import dayjs from 'dayjs';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  orderBy,
  query,
  where, // ✅ Dùng để cập nhật số dư ví cực nhanh
  writeBatch
} from 'firebase/firestore';
import { getCategoryById } from '../constants/categories';
import { CategoryId, Transaction, TransactionType } from '../types';
import { uploadImageToCloudinary } from './cloudinaryService';
import { db } from './firebase';

const DEV_LOG = __DEV__;
const debugLog = (...args: unknown[]) => {
  if (DEV_LOG) {
    console.log(...args);
  }
};

const debugWarn = (...args: unknown[]) => {
  if (DEV_LOG) {
    console.warn(...args);
  }
};

// Định nghĩa kiểu dữ liệu truyền vào từ Store (Đã làm sạch amount thành number)
export type AddTransactionData = {
  amount: number;
  type: TransactionType;
  categoryId: CategoryId;
  note: string;
  date: string;
  walletId: string;
  walletName: string;
};

const COLLECTION = 'transactions';
export const transactionService = {
  // ─── Lấy tất cả (Dùng cho logic Store hiện tại) ────────────────
  getAll: async (userId: string): Promise<Transaction[]> => {
    const q = query(
      collection(db, COLLECTION),
      where('userId', '==', userId),
      orderBy('timestamp', 'desc')
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Transaction));
  },

  // ─── Lấy theo tháng (Tối ưu với Denormalized field) ─────────────
  getByMonth: async (userId: string, month: string): Promise<Transaction[]> => {
    const q = query(
      collection(db, COLLECTION),
      where('userId', '==', userId),
      where('month', '==', month),
      orderBy('timestamp', 'desc')
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Transaction));
  },

  // ─── THÊM GIAO DỊCH & CẬP NHẬT VÍ (Atomic Operation) ─────────────
  add: async (userId: string, data: AddTransactionData, imageUri?: string): Promise<Transaction> => {
    const now = Date.now();
    const dateObj = dayjs(data.date);
    let imageUrl: string | undefined;

    // 1. Xử lý Upload ảnh (nếu có)
    if (imageUri) {
      try {
        debugLog(`[Transaction Add] 🖼️ Bắt đầu upload ảnh...`);
        imageUrl = await uploadImageToCloudinary(imageUri, `spendly/${userId}/receipts`);
        debugLog(`[Transaction Add] ✅ Ảnh đã lưu vào Cloudinary: ${imageUrl}`);
      } catch (e) {
        debugWarn('[Transaction Add] ⚠️ Upload ảnh thất bại:', e);
        debugWarn('[Transaction Add] 📝 Chuyển sang lưu local URI để không mất ảnh');
        imageUrl = imageUri;
      }
    } else {
      debugLog(`[Transaction Add] ℹ️ Không có ảnh đính kèm`);
    }

    // 2. Chuẩn bị dữ liệu Payload
    const payload: Omit<Transaction, 'id'> = {
      userId,
      amount: data.amount,
      type: data.type,
      categoryId: data.categoryId,
      categoryName: getCategoryById(data.categoryId).name,
      note: data.note.trim(),
      date: data.date,
      month: dateObj.format('YYYY-MM'),
      year: dateObj.format('YYYY'),
      timestamp: dateObj.valueOf(),
      walletId: data.walletId,
      walletName: data.walletName,
      ...(imageUrl ? { imageUrl } : {}),
      createdAt: now,
      updatedAt: now,
    };

    // 3. Sử dụng WriteBatch để đảm bảo: Thêm giao dịch XONG thì Ví PHẢI được trừ/cộng tiền
    const batch = writeBatch(db);
    const txRef = doc(collection(db, COLLECTION));
    const walletRef = doc(db, 'wallets', data.walletId);

    // Tính toán số tiền thay đổi cho ví
    // Nếu chi tiêu: balance = balance - amount
    // Nếu thu nhập: balance = balance + amount
    const balanceChange = data.type === 'expense' ? -data.amount : data.amount;

    batch.set(txRef, payload);
    batch.update(walletRef, { 
      balance: increment(balanceChange),
      updatedAt: now 
    });

    debugLog(`[Transaction Add] 📋 Chuẩn bị dữ liệu giao dịch:`, {
      amount: data.amount,
      type: data.type,
      date: data.date,
      hasImage: !!imageUrl,
      imageUrl: imageUrl || '(không có)',
    });

    debugLog(`[Transaction Add] 💾 Lưu vào Firebase...`);
    await batch.commit();
    debugLog(`[Transaction Add] ✅ Giao dịch đã được lưu vào Firebase (ID: ${txRef.id})`);
    debugLog(`[Transaction Add] 📊 Dữ liệu đã lưu:`, payload);

    return { id: txRef.id, ...payload };
  },

  // ─── XÓA GIAO DỊCH & HOÀN TIỀN VÀO VÍ ───────────────────────────
  delete: async (transactionId: string): Promise<void> => {
    // 1. Lấy thông tin giao dịch trước khi xóa để biết cần hoàn bao nhiêu tiền vào ví
    const txDoc = await getDoc(doc(db, COLLECTION, transactionId));
    if (!txDoc.exists()) return;

    const txData = txDoc.data() as Transaction;
    const batch = writeBatch(db);
    const walletRef = doc(db, 'wallets', txData.walletId);

    // Tính toán số tiền cần hoàn lại
    // Nếu trước đó chi tiêu (đã trừ tiền): giờ xóa đi thì phải CỘNG lại tiền
    const refundAmount = txData.type === 'expense' ? txData.amount : -txData.amount;

    batch.delete(txDoc.ref);
    batch.update(walletRef, { 
      balance: increment(refundAmount),
      updatedAt: Date.now() 
    });

    await batch.commit();
  },

  // ─── CẬP NHẬT GIAO DỊCH (Đồng bộ đầy đủ như màn thêm) ───────────
  update: async (transaction: Transaction, imageUri?: string): Promise<Transaction> => {
    const txRef = doc(db, COLLECTION, transaction.id);
    const existingSnap = await getDoc(txRef);
    if (!existingSnap.exists()) {
      throw new Error('Không tìm thấy giao dịch để cập nhật');
    }

    const previousTx = existingSnap.data() as Transaction;
    const updatedAt = Date.now();
    const dateObj = dayjs(transaction.date);
    let nextImageUrl = previousTx.imageUrl;

    if (imageUri) {
      try {
        debugLog(`[Transaction Update] 🖼️ Bắt đầu upload ảnh mới...`);
        nextImageUrl = await uploadImageToCloudinary(imageUri, `spendly/${transaction.userId}/receipts`);
        debugLog(`[Transaction Update] ✅ Ảnh mới đã lưu vào Cloudinary: ${nextImageUrl}`);
      } catch (e) {
        console.error(`[Transaction Update] ❌ Upload ảnh thất bại:`, e);
        debugLog(`[Transaction Update] ℹ️ Chuyển sang local URI để tránh mất ảnh mới`);
        nextImageUrl = imageUri;
      }
    } else {
      debugLog(`[Transaction Update] ℹ️ Không có ảnh mới, giữ ảnh cũ`);
    }

    const txPayload = {
      amount: transaction.amount,
      type: transaction.type,
      categoryId: transaction.categoryId,
      categoryName: getCategoryById(transaction.categoryId).name,
      note: transaction.note.trim(),
      date: transaction.date,
      month: dateObj.format('YYYY-MM'),
      year: dateObj.format('YYYY'),
      timestamp: dateObj.valueOf(),
      walletId: transaction.walletId,
      walletName: transaction.walletName,
      ...(imageUri ? { imageUrl: nextImageUrl } : {}),
      updatedAt,
    };

    const prevWalletEffect = previousTx.type === 'expense' ? -previousTx.amount : previousTx.amount;
    const nextWalletEffect = transaction.type === 'expense' ? -transaction.amount : transaction.amount;

    const batch = writeBatch(db);
    batch.update(txRef, txPayload);

    if (previousTx.walletId === transaction.walletId) {
      const delta = -prevWalletEffect + nextWalletEffect;
      if (delta !== 0) {
        batch.update(doc(db, 'wallets', transaction.walletId), {
          balance: increment(delta),
          updatedAt,
        });
      }
    } else {
      batch.update(doc(db, 'wallets', previousTx.walletId), {
        balance: increment(-prevWalletEffect),
        updatedAt,
      });
      batch.update(doc(db, 'wallets', transaction.walletId), {
        balance: increment(nextWalletEffect),
        updatedAt,
      });
    }

    debugLog(`[Transaction Update] 💾 Lưu thay đổi vào Firebase...`);
    await batch.commit();
    debugLog(`[Transaction Update] ✅ Giao dịch đã được cập nhật (ID: ${transaction.id})`);
    debugLog(`[Transaction Update] 📊 Dữ liệu cập nhật:`, txPayload);

    return {
      ...previousTx,
      ...transaction,
      categoryName: getCategoryById(transaction.categoryId).name,
      note: transaction.note.trim(),
      month: dateObj.format('YYYY-MM'),
      year: dateObj.format('YYYY'),
      timestamp: dateObj.valueOf(),
      ...(imageUri ? { imageUrl: nextImageUrl } : {}),
      updatedAt,
    };
  },
};
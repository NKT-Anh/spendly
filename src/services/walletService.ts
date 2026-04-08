import { collection, deleteDoc, doc, getDocs, query, setDoc, updateDoc, where } from 'firebase/firestore';
import { DEFAULT_WALLET_ID, DEFAULT_WALLET_NAME } from '../constants/categories';
import { Wallet, WalletType } from '../types';
import { db } from './firebase';

const COLLECTION = 'wallets';

export type CreateWalletInput = {
  name: string;
  type: WalletType;
  balance: number;
  color: string;
  icon: string;
};

export type UpdateWalletInput = Partial<Pick<Wallet, 'name' | 'type' | 'balance' | 'color' | 'icon'>>;

const getDefaultIcon = (type: WalletType): string => {
  switch (type) {
    case 'cash':
      return 'cash-multiple';
    case 'bank':
      return 'bank';
    case 'credit-card':
      return 'credit-card-outline';
    case 'debit-card':
      return 'credit-card-check-outline';
    case 'saving':
      return 'piggy-bank';
    case 'e-wallet':
    default:
      return 'wallet';
  }
};

export const walletService = {
  async getByUser(userId: string): Promise<Wallet[]> {
    const q = query(collection(db, COLLECTION), where('userId', '==', userId));
    const snapshot = await getDocs(q);

    const wallets = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Wallet));
    return wallets.sort((a, b) => b.updatedAt - a.updatedAt);
  },

  async create(userId: string, input: CreateWalletInput): Promise<Wallet> {
    const now = Date.now();
    const walletRef = doc(collection(db, COLLECTION));

    const wallet: Wallet = {
      id: walletRef.id,
      userId,
      name: input.name.trim(),
      type: input.type,
      balance: input.balance,
      color: input.color,
      icon: input.icon || getDefaultIcon(input.type),
      createdAt: now,
      updatedAt: now,
    };

    await setDoc(walletRef, wallet);

    return wallet;
  },

  async ensureDefaultWallet(userId: string): Promise<Wallet> {
    const now = Date.now();
    const walletRef = doc(db, COLLECTION, DEFAULT_WALLET_ID + '_' + userId);
    const wallet: Wallet = {
      id: walletRef.id,
      userId,
      name: DEFAULT_WALLET_NAME,
      type: 'cash',
      balance: 0,
      color: '#10B981',
      icon: 'cash-multiple',
      createdAt: now,
      updatedAt: now,
    };

    await setDoc(walletRef, wallet, { merge: true });
    return wallet;
  },

  async update(walletId: string, updates: UpdateWalletInput): Promise<void> {
    const walletRef = doc(db, COLLECTION, walletId);
    await updateDoc(walletRef, {
      ...updates,
      updatedAt: Date.now(),
    });
  },

  async delete(walletId: string): Promise<void> {
    await deleteDoc(doc(db, COLLECTION, walletId));
  },
};

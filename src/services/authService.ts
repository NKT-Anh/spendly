// ============================================================
// SPENDLY - Auth Service v2 (Premium & Sync)
// Đồng bộ với User type v2 (createdAt/updatedAt: number)
// Tích hợp Reset Password & Error Handling
// ============================================================
import {
    createUserWithEmailAndPassword,
    EmailAuthProvider,
    User as FirebaseUser,
    onAuthStateChanged,
    reauthenticateWithCredential,
    sendPasswordResetEmail,
    signInWithEmailAndPassword,
    signOut,
    updatePassword,
    updateProfile,
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { User } from '../types';
import { auth, db } from './firebase';

// ─── Helper: Chuyển đổi Firebase User sang App User ────────────────────────
const toAppUser = async (firebaseUser: FirebaseUser): Promise<User> => {
  try {
    const docRef = doc(db, 'users', firebaseUser.uid);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      const data = docSnap.data();
      return {
        id: firebaseUser.uid,
        name: data.name ?? firebaseUser.displayName ?? 'User',
        email: firebaseUser.email ?? '',
        avatar: data.avatar,               // ✅ field name: avatar
        spendingGroupId: data.spendingGroupId ?? data.householdId,
        createdAt: data.createdAt ?? Date.now(),
        updatedAt: data.updatedAt ?? Date.now(),
      };
    }
  } catch (e) {
    console.warn('[Spendly] Lỗi khi lấy dữ liệu Firestore:', e);
  }

  // Fallback nếu chưa có doc trong Firestore (để app không bị crash)
  const now = Date.now();
  return {
    id: firebaseUser.uid,
    name: firebaseUser.displayName ?? 'Người dùng',
    email: firebaseUser.email ?? '',
    createdAt: now,
    updatedAt: now,
  };
};

export const authService = {
  // ─── Đăng ký (Register) ──────────────────────────────────────────────────
  register: async (name: string, email: string, password: string): Promise<User> => {
    // 1. Tạo account trên Firebase Auth
    const { user } = await createUserWithEmailAndPassword(auth, email, password);
    
    // 2. Cập nhật Profile cơ bản
    await updateProfile(user, { displayName: name });

    const now = Date.now();
    const userDoc: User = {
      id: user.uid,
      name,
      email,
      createdAt: now,
      updatedAt: now,
    };

    // 3. Lưu doc người dùng vào Firestore
    await setDoc(doc(db, 'users', user.uid), userDoc);

    return userDoc;
  },

  // ─── Đăng nhập (Login) ───────────────────────────────────────────────────
  login: async (email: string, password: string): Promise<User> => {
    const { user } = await signInWithEmailAndPassword(auth, email, password);
    return toAppUser(user);
  },

  // ─── Quên mật khẩu (Reset Password) ─────────────────────────────────────
  resetPassword: async (email: string): Promise<void> => {
    try {
      await sendPasswordResetEmail(auth, email);
    } catch (error) {
      // Ném lỗi để Store/UI xử lý map message Tiếng Việt
      throw error;
    }
  },

  // ─── Đăng xuất (Logout) ──────────────────────────────────────────────────
  logout: async (): Promise<void> => {
    await signOut(auth);
  },

  // ─── Cập nhật hồ sơ tài khoản ─────────────────────────────────────────────
  updateAccountProfile: async (userId: string, payload: { name: string; avatar?: string }): Promise<User> => {
    const now = Date.now();
    const docRef = doc(db, 'users', userId);

    await updateDoc(docRef, {
      name: payload.name,
      avatar: payload.avatar,
      updatedAt: now,
    });

    const currentUser = auth.currentUser;
    if (currentUser && currentUser.uid === userId) {
      await updateProfile(currentUser, {
        displayName: payload.name,
        photoURL: payload.avatar || null,
      });
    }

    const updatedSnap = await getDoc(docRef);
    if (updatedSnap.exists()) {
      const data = updatedSnap.data();
      return {
        id: userId,
        name: data.name ?? payload.name,
        email: data.email ?? currentUser?.email ?? '',
        avatar: data.avatar,
        spendingGroupId: data.spendingGroupId ?? data.householdId,
        createdAt: data.createdAt ?? now,
        updatedAt: data.updatedAt ?? now,
      };
    }

    return {
      id: userId,
      name: payload.name,
      email: currentUser?.email ?? '',
      avatar: payload.avatar,
      createdAt: now,
      updatedAt: now,
    };
  },
  // ─── Đổi mật khẩu ────────────────────────────────────────────────────────
  changePassword: async (currentPassword: string, newPassword: string): Promise<void> => {
    const currentUser = auth.currentUser;
    if (!currentUser || !currentUser.email) {
      throw new Error('Bạn chưa đăng nhập');
    }

    // Xác thực lại với mật khẩu hiện tại trước khi thay đổi
    const credential = EmailAuthProvider.credential(currentUser.email, currentPassword);
    try {
      await reauthenticateWithCredential(currentUser, credential);
    } catch (error: any) {
      if (error.code === 'auth/wrong-password') {
        throw new Error('Mật khẩu hiện tại không chính xác');
      }
      throw new Error('Không thể xác thực mật khẩu');
    }

    // Đổi mật khẩu
    try {
      await updatePassword(currentUser, newPassword);
    } catch (error: any) {
      if (error.code === 'auth/weak-password') {
        throw new Error('Mật khẩu mới quá yếu (tối thiểu 6 ký tự)');
      }
      throw new Error('Không thể đổi mật khẩu');
    }
  },
  // ─── Theo dõi trạng thái Auth (Auth Listener) ───────────────────────────
  onAuthStateChange: (callback: (user: User | null) => void): (() => void) => {
    return onAuthStateChanged(auth, async (firebaseUser: FirebaseUser | null) => {
      if (firebaseUser) {
        const appUser = await toAppUser(firebaseUser);
        callback(appUser);
      } else {
        callback(null);
      }
    });
  },
};
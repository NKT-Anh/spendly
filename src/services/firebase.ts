import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

import { FIREBASE_CONFIG } from '../constants/config';

let app;

if (getApps().length === 0) {
  app = initializeApp(FIREBASE_CONFIG);
} else {
  app = getApp();
}

// 🔥 Dùng mặc định (ổn định nhất với Expo)
const auth = getAuth(app);

const db = getFirestore(app);

export { auth, db };


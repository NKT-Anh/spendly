// ============================================================
// SPENDLY - Firebase Configuration (Sample)
// Replace these values with your actual Firebase project config
// ============================================================

// export const FIREBASE_CONFIG = {
//   apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY!,
//   authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN!,
//   projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID!,
//   storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET!,
//   messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID!,
//   appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID!,
//   measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID!,
// };
export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBjzW6yHrus5ojY75ygSNk1Xzs_4Vcg87g",
  authDomain: "spendly-60cfc.firebaseapp.com",
  projectId: "spendly-60cfc",
  storageBucket: "spendly-60cfc.firebasestorage.app",
  messagingSenderId: "105065141572",
  appId: "1:105065141572:web:97f4d7e825421031333311",
  measurementId: "G-F3P8EBCM8H",
};
// App config
export const APP_CONFIG = {
  maxImageSize: 5 * 1024 * 1024, // 5MB
  dateFormat: 'DD/MM/YYYY',
  currency: 'VND',
  currencySymbol: '₫',
};

export const CLOUDINARY_CONFIG = {
  cloudName: process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME || '',
  uploadPreset: process.env.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET || '',
  apiKey: process.env.EXPO_PUBLIC_CLOUDINARY_API_KEY || '',
};

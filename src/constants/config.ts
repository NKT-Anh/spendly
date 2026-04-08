// ============================================================
// SPENDLY - Firebase Configuration (Sample)
// Replace these values with your actual Firebase project config
// ============================================================

export const FIREBASE_CONFIG = {
  // apiKey: 'YOUR_API_KEY',
  // authDomain: 'YOUR_PROJECT_ID.firebaseapp.com',
  // projectId: 'YOUR_PROJECT_ID',
  // storageBucket: 'YOUR_PROJECT_ID.appspot.com',
  // messagingSenderId: 'YOUR_MESSAGING_SENDER_ID',
  // appId: 'YOUR_APP_ID',
  apiKey: "AIzaSyBjzW6yHrus5ojY75ygSNk1Xzs_4Vcg87g",
  authDomain: "spendly-60cfc.firebaseapp.com",
  projectId: "spendly-60cfc",
  storageBucket: "spendly-60cfc.firebasestorage.app",
  messagingSenderId: "105065141572",
  appId: "1:105065141572:web:97f4d7e825421031333311",
  measurementId: "G-F3P8EBCM8H"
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

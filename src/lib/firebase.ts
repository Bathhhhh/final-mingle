import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, signOut, onAuthStateChanged, User } from 'firebase/auth';
import { getFirestore, initializeFirestore } from 'firebase/firestore';

export const firebaseConfig = {
  projectId: "zealous-sunup-4lcf1",
  appId: "1:325986023497:web:cc5a725b52f648f76e2798",
  apiKey: "AIzaSyDkIurt-0hSvmjC-g-vElN9anPC9fwqPPA",
  authDomain: "zealous-sunup-4lcf1.firebaseapp.com",
  firestoreDatabaseId: "ai-studio-flowoscodeanalyz-5d0ecb6c-eeee-4982-82b4-6067f9698bc8",
  storageBucket: "zealous-sunup-4lcf1.firebasestorage.app",
  messagingSenderId: "325986023497",
  measurementId: "",
  oAuthClientId: "325986023497-aep40eh2qtgvu9buk7tu5jkf982uvtl2.apps.googleusercontent.com",
  recaptchaSiteKey: ""
};

// Initialize Firebase App
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Initialize Firestore (support custom database ID)
export const db = firebaseConfig.firestoreDatabaseId
  ? initializeFirestore(app, {}, firebaseConfig.firestoreDatabaseId)
  : getFirestore(app);

// Initialize Authentication
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account'
});

export { signInWithPopup, signInWithRedirect, getRedirectResult, signOut, onAuthStateChanged };
export type { User };

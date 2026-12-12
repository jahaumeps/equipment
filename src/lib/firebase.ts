import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithCredential,
  connectAuthEmulator,
  signOut,
} from 'firebase/auth';
import {
  getFirestore,
  connectFirestoreEmulator,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  query,
  where,
  getDocs,
  onSnapshot,
  addDoc,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  firestoreDatabaseId: import.meta.env.VITE_FIREBASE_FIRESTORE_DB_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

export const isEmulatorMode = import.meta.env.VITE_USE_EMULATOR === 'true';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const storage = getStorage(app);

if (isEmulatorMode) {
  const g = globalThis as typeof globalThis & { __FIREBASE_EMULATORS_CONNECTED__?: boolean };
  if (!g.__FIREBASE_EMULATORS_CONNECTED__) {
    const authHost = import.meta.env.VITE_AUTH_EMULATOR_HOST || 'http://127.0.0.1:9099';
    const firestoreHost = import.meta.env.VITE_FIRESTORE_EMULATOR_HOST || '127.0.0.1';
    const firestorePort = Number(import.meta.env.VITE_FIRESTORE_EMULATOR_PORT || 8080);
    connectAuthEmulator(auth, authHost, { disableWarnings: true });
    connectFirestoreEmulator(db, firestoreHost, firestorePort);
    g.__FIREBASE_EMULATORS_CONNECTED__ = true;
  }
}

export const googleProvider = new GoogleAuthProvider();

// Ensure it's a MEPS institution account
googleProvider.setCustomParameters({
  hd: 'tc.meps.tp.edu.tw',
});

export const signIn = async () => {
  try {
    return await signInWithPopup(auth, googleProvider);
  } catch (err: any) {
    const code = err?.code as string | undefined;
    if (code === 'auth/popup-blocked') {
      await signInWithRedirect(auth, googleProvider);
      return null;
    }
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      return null;
    }
    console.error('Google 登入失敗:', err);
    const hint =
      code === 'auth/unauthorized-domain'
        ? '請確認目前網域已加入 Firebase Authorized domains，或改用 localhost / Emulator 模式。'
        : '請稍後再試，或改用本機 Chrome／Safari 開啟。';
    alert(`登入失敗（${code || 'unknown'}）：${hint}`);
    return null;
  }
};

export const checkRedirectSignIn = () =>
  getRedirectResult(auth).catch((err: any) => {
    const code = err?.code as string | undefined;
    console.error('Google Redirect 登入失敗:', err);
    alert(`登入失敗（${code || 'unknown'}）：${err?.message || '請稍後再試'}`);
    return null;
  });

export const signInWithEmulatorAccount = async (email: string, displayName: string, sub: string) => {
  if (!isEmulatorMode) {
    throw new Error('Emulator quick sign-in requires VITE_USE_EMULATOR=true');
  }
  const fakeIdToken = JSON.stringify({
    sub,
    email,
    email_verified: true,
    name: displayName,
  });
  const credential = GoogleAuthProvider.credential(fakeIdToken);
  return signInWithCredential(auth, credential);
};

export const logOut = () => signOut(auth);

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  role: 'admin' | 'teacher';
}

export const getUserProfile = async (uid: string): Promise<UserProfile | null> => {
  const docRef = doc(db, 'users', uid);
  const docSnap = await getDoc(docRef);
  if (docSnap.exists()) {
    return { uid, ...docSnap.data() } as UserProfile;
  }
  return null;
};

export const registerUser = async (user: any): Promise<UserProfile> => {
  // Special case: bootstrap the user who requested the app as admin
  const isBootstrapAdmin = user.email === 'jahaulin@tc.meps.tp.edu.tw';
  
  const profile: UserProfile = {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    role: isBootstrapAdmin ? 'admin' : 'teacher',
  };
  await setDoc(doc(db, 'users', user.uid), {
    email: profile.email,
    displayName: profile.displayName,
    role: profile.role
  });
  return profile;
};

import { initializeApp, getApps, FirebaseApp } from "firebase/app";
import { getFirestore, Firestore } from "firebase/firestore";
import { getAuth, Auth } from "firebase/auth";

let app: FirebaseApp | undefined;
let db: Firestore | undefined;
let auth: Auth | undefined;
let firebaseConfigured = false;

function isValidConfig(config: Record<string, string | undefined>): boolean {
  // Check if config has real values (not empty or placeholder)
  const apiKey = config.apiKey;
  const projectId = config.projectId;

  if (!apiKey || !projectId) return false;
  if (apiKey.includes("your_") || projectId.includes("your_")) return false;
  if (apiKey === "" || projectId === "") return false;

  return true;
}

export function initializeFirebase(config?: {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}) {
  if (getApps().length > 0) {
    app = getApps()[0];
    db = getFirestore(app);
    auth = getAuth(app);
    firebaseConfigured = true;
    return { app, db, auth };
  }

  const firebaseConfig = config || {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  };

  // Only initialize if we have valid config
  if (isValidConfig(firebaseConfig as Record<string, string | undefined>)) {
    try {
      app = initializeApp(firebaseConfig);
      db = getFirestore(app);
      auth = getAuth(app);
      firebaseConfigured = true;
    } catch (error) {
      console.warn("Firebase initialization failed:", error);
      firebaseConfigured = false;
    }
  } else {
    // Firebase not configured - app will work without persistence
    firebaseConfigured = false;
  }

  return { app, db, auth };
}

export function isFirebaseConfigured(): boolean {
  return firebaseConfigured;
}

export function getFirebaseApp() {
  if (!app && !firebaseConfigured) {
    initializeFirebase();
  }
  return app;
}

export function getFirestoreDb() {
  if (!db && !firebaseConfigured) {
    initializeFirebase();
  }
  return db;
}

export function getFirebaseAuth() {
  if (!auth && !firebaseConfigured) {
    initializeFirebase();
  }
  return auth;
}

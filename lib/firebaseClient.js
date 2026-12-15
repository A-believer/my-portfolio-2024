import { getApp, getApps, initializeApp } from "firebase/app";

const firebaseConfig = {
  apiKey:
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ||
    "AIzaSyBizTgdrdbhTDXVUbD2EE8r_f2Q1MCexTA",
  authDomain:
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ||
    "davidabolade.firebaseapp.com",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "davidabolade",
  storageBucket:
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET ||
    "davidabolade.firebasestorage.app",
  messagingSenderId:
    process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "51555177607",
  appId:
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID ||
    "1:51555177607:web:3825ff9ead65feaa9a1422",
  measurementId:
    process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || "G-Z7YDWZMZ2W",
};

let analyticsInstance = null;

export function getFirebaseClientApp() {
  return getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
}

export async function initFirebaseAnalytics() {
  if (typeof window === "undefined") return null;
  if (analyticsInstance) return analyticsInstance;

  const { getAnalytics, isSupported } = await import("firebase/analytics");
  if (!(await isSupported())) return null;

  analyticsInstance = getAnalytics(getFirebaseClientApp());
  return analyticsInstance;
}

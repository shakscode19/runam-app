// firebase.js
import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Firebase project configuration
const firebaseConfig = {
  apiKey: "AIzaSyDXozJpnFZ4L_lKQ-o2ncwvTenS-fOefF0",
  authDomain: "runam-ac736.firebaseapp.com",
  projectId: "runam-ac736",
  storageBucket: "runam-ac736.appspot.com",
  messagingSenderId: "1026556628000",
  appId: "1:1026556628000:web:eb1fd443e4b7bc05368045",
};

// Initialize Firebase App
// Prevent re-initialization when hot reloading in Expo
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

// Initialize Firebase services
export const auth = getAuth(app);      // Authentication
export const db = getFirestore(app);   // Firestore Database
export const storage = getStorage(app); // Storage


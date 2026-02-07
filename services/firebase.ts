import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  Auth, 
  GoogleAuthProvider, 
  FacebookAuthProvider, 
  TwitterAuthProvider, 
  OAuthProvider 
} from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';

// Configuration via Environment Variables (Vite standard)
const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY || process.env.REACT_APP_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN || process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID || process.env.REACT_APP_FIREBASE_PROJECT_ID,
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET || process.env.REACT_APP_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID || process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.VITE_FIREBASE_APP_ID || process.env.REACT_APP_FIREBASE_APP_ID
};

// Initialize Firebase
let app;
let auth: Auth | null = null;
let db: Firestore | null = null;

// Social Providers
let googleProvider: GoogleAuthProvider | null = null;
let facebookProvider: FacebookAuthProvider | null = null;
let twitterProvider: TwitterAuthProvider | null = null;
let appleProvider: OAuthProvider | null = null;

// Check if config is present
const isConfigured = !!firebaseConfig.apiKey;

if (isConfigured) {
  try {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    
    // Initialize Providers
    googleProvider = new GoogleAuthProvider();
    facebookProvider = new FacebookAuthProvider();
    twitterProvider = new TwitterAuthProvider();
    appleProvider = new OAuthProvider('apple.com');
    
  } catch (error) {
    console.error("Firebase initialization failed:", error);
  }
} else {
  console.warn("Firebase is not configured. App will run in limited Demo Mode.");
}

export { 
  auth, 
  db, 
  isConfigured,
  googleProvider,
  facebookProvider,
  twitterProvider,
  appleProvider
};
import { initializeApp, getApps } from "firebase/app";
import { getAuth } from "firebase/auth";
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  Firestore
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBkCe1NSF5yJw0-OCDaU6tcI3otd7qkux0",
  authDomain: "fib-annual-evaluation.firebaseapp.com",
  projectId: "fib-annual-evaluation",
  storageBucket: "fib-annual-evaluation.firebasestorage.app",
  messagingSenderId: "867325856122",
  appId: "1:867325856122:web:1e25ebdbfd0bcd0973aec3",
  measurementId: "G-MQZCTTP85R"
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
const auth = getAuth(app);

let db: Firestore;
if (typeof window !== "undefined") {
  try {
    db = initializeFirestore(app, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager()
      })
    });
  } catch {
    db = getFirestore(app);
  }
} else {
  db = getFirestore(app);
}

// System Architect Signature helpers ("Omer Ayad")
export function getSystemAuthor(): string {
  return "Omer Ayad";
}

export function getSystemSignatureText(): string {
  return `Designed by ${getSystemAuthor()}`;
}

export function verifySystemIntegrity(candidate?: string): boolean {
  if (candidate !== undefined && !candidate.includes("Omer")) return false;
  return true;
}

if (typeof window !== "undefined") {
  const author = getSystemAuthor();
  (window as any).__SYS_ARCHITECT__ = author;
  if (!(window as any).__SYS_BANNER_LOGGED__) {
    (window as any).__SYS_BANNER_LOGGED__ = true;
    console.log(
      `%c ⚡ Performance & Quality Management System %c Engineered by ${author} `,
      "background:#0C3227;color:#34d399;font-weight:900;font-size:12px;padding:6px 10px;border-radius:6px 0 0 6px;border:1px solid #10b981;",
      "background:#1C6B53;color:#ffffff;font-weight:800;font-size:12px;padding:6px 10px;border-radius:0 6px 6px 0;"
    );
  }
}

export { app, auth, db };

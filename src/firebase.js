import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import {
  getFirestore,
  doc,
  setDoc,
  deleteDoc,
  serverTimestamp,
} from "firebase/firestore";
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY,
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID,
  storageBucket: process.env.REACT_APP_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.REACT_APP_FIREBASE_APP_ID,
  measurementId: process.env.REACT_APP_FIREBASE_MEASUREMENT_ID,
};

const app = initializeApp(firebaseConfig);
export const storage = getStorage(app);

// Auth
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// Firestore
export const db = getFirestore(app);

// Đăng nhập Google
export const signInWithGoogle = () => signInWithPopup(auth, googleProvider);

// Đăng xuất
export const logout = () => signOut(auth);

// Hỗ trợ cả API trả về id hoặc _id
const getComicId = (comicOrId) => {
  if (!comicOrId) return null;
  if (typeof comicOrId === "string" || typeof comicOrId === "number") {
    return String(comicOrId);
  }
  return (
    String(
      comicOrId.id ??
        comicOrId._id ??
        comicOrId.comicId ??
        comicOrId.slug ??
        "",
    ) || null
  );
};

export const saveReadingHistory = async (uid, comic) => {
  const comicId = getComicId(comic);
  if (!uid || !comicId) return;

  await setDoc(
    doc(db, "users", uid, "readingHistory", comicId),
    {
      comicId,
      title: comic?.title ?? comic?.name ?? "",
      cover: comic?.cover ?? comic?.thumb_url ?? "",
      slug: comic?.slug ?? "",
      chapter: comic?.chapter ?? "",
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
};

export const addFollow = async (uid, comic) => {
  const comicId = getComicId(comic);
  if (!uid || !comicId) return;

  await setDoc(
    doc(db, "users", uid, "following", comicId),
    {
      comicId,
      title: comic?.title ?? comic?.name ?? "",
      cover: comic?.cover ?? comic?.thumb_url ?? "",
      slug: comic?.slug ?? "",
      followedAt: serverTimestamp(),
    },
    { merge: true },
  );
};

export const removeFollow = async (uid, comicOrId) => {
  const comicId = getComicId(comicOrId);
  if (!uid || !comicId) return;
  await deleteDoc(doc(db, "users", uid, "following", comicId));
};

export default app;

import { useState, useEffect } from 'react';
import { db } from './firebase';
import { doc, getDoc, setDoc, collection, onSnapshot, deleteDoc } from 'firebase/firestore';
import { useAuth } from './AuthContext';

export function useUserData() {
  const { user } = useAuth();
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [readHistory, setReadHistory] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!user || !db) {
      setBookmarks([]);
      setReadHistory({});
      return;
    }

    const bookmarksRef = collection(db, 'users', user.uid, 'bookmarks');
    const unsubBookmarks = onSnapshot(bookmarksRef, (snapshot) => {
      const bks: string[] = [];
      snapshot.forEach(doc => bks.push(doc.id));
      setBookmarks(bks);
    });

    const historyRef = collection(db, 'users', user.uid, 'history');
    const unsubHistory = onSnapshot(historyRef, (snapshot) => {
      const hist: Record<string, string> = {};
      snapshot.forEach(doc => {
        hist[doc.id] = doc.data().chapterId;
      });
      setReadHistory(hist);
    });

    return () => {
      unsubBookmarks();
      unsubHistory();
    };
  }, [user]);

  const toggleBookmark = async (mangaId: string) => {
    if (!user || !db) return;
    const docRef = doc(db, 'users', user.uid, 'bookmarks', mangaId);
    if (bookmarks.includes(mangaId)) {
      await deleteDoc(docRef);
    } else {
      await setDoc(docRef, { savedAt: new Date().toISOString() });
    }
  };

  const updateReadHistory = async (mangaId: string, chapterId: string) => {
    if (!user || !db) return;
    const docRef = doc(db, 'users', user.uid, 'history', mangaId);
    await setDoc(docRef, { chapterId, readAt: new Date().toISOString() });
  };

  return { bookmarks, readHistory, toggleBookmark, updateReadHistory };
}

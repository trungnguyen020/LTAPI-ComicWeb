// src/context/AuthContext.js
import { createContext, useContext, useEffect, useState } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  signInWithPopup,
  onAuthStateChanged,
  updateProfile,
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, googleProvider, db } from "../firebase";
import { addFollow, removeFollow, saveReadingHistory } from "../firebase";

const AuthContext = createContext();
export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);

  // Đọc role từ Firestore
  const fetchRole = async (uid) => {
    try {
      const userDoc = await getDoc(doc(db, "users", uid));
      if (userDoc.exists()) return userDoc.data().role || "user";
      return "user";
    } catch {
      return "user";
    }
  };

  // Kiểm tra user có đang bị ban không
  const checkBan = async (uid) => {
    try {
      const userDoc = await getDoc(doc(db, "users", uid));
      if (!userDoc.exists()) return false;
      const data = userDoc.data();
      if (!data.banned || !data.banUntil) return false;
      // Nếu thời gian ban đã hết thì tự động gỡ ban
      if (new Date(data.banUntil) <= new Date()) {
        await setDoc(
          doc(db, "users", uid),
          { banned: false, banUntil: null },
          { merge: true },
        );
        return false;
      }
      return data.banUntil; // Trả về thời gian hết ban
    } catch {
      return false;
    }
  };

  // Đăng ký
  const register = async (email, password, displayName) => {
    const result = await createUserWithEmailAndPassword(auth, email, password);
    await updateProfile(result.user, { displayName });
    await setDoc(doc(db, "users", result.user.uid), {
      displayName,
      email,
      role: "user",
      banned: false,
      banUntil: null,
    });
    return result;
  };

  // Đăng nhập bằng email — kiểm tra ban trước
  const login = async (email, password) => {
    const result = await signInWithEmailAndPassword(auth, email, password);
    const banUntil = await checkBan(result.user.uid);
    if (banUntil) {
      // Đăng xuất ngay nếu bị ban
      await signOut(auth);
      const timeLeft = new Date(banUntil);
      const diffMs = timeLeft - new Date();
      const diffMins = Math.ceil(diffMs / 60000);
      const hours = Math.floor(diffMins / 60);
      const mins = diffMins % 60;
      const timeStr =
        hours > 0 ? `${hours} giờ ${mins} phút` : `${diffMins} phút`;
      throw new Error(`BAN:Tài khoản của bạn bị khóa trong ${timeStr} nữa.`);
    }
    return result;
  };

  // Đăng nhập Google — kiểm tra ban
  const loginWithGoogle = async () => {
    const result = await signInWithPopup(auth, googleProvider);
    const banUntil = await checkBan(result.user.uid);
    if (banUntil) {
      await signOut(auth);
      throw new Error("BAN:Tài khoản của bạn đang bị khóa.");
    }
    // Tạo document nếu chưa có
    const userDoc = await getDoc(doc(db, "users", result.user.uid));
    if (!userDoc.exists()) {
      await setDoc(doc(db, "users", result.user.uid), {
        displayName: result.user.displayName,
        email: result.user.email,
        role: "user",
        banned: false,
        banUntil: null,
      });
    }
    return result;
  };

  // Đăng xuất
  const logout = () => {
    setRole(null);
    return signOut(auth);
  };

  // Kiểm tra truyện có đang được theo dõi không
  const isFollowing = async (uid, comicId) => {
    if (!uid || !comicId) return false;
    try {
      const followingDoc = await getDoc(
        doc(db, "users", uid, "following", String(comicId)),
      );
      return followingDoc.exists();
    } catch {
      return false;
    }
  };

  // Thêm truyện vào danh sách theo dõi
  const followComic = async (uid, comic) => {
    if (!uid || !comic) return false;
    try {
      await addFollow(uid, comic);
      return true;
    } catch (error) {
      console.error("Lỗi khi theo dõi truyện:", error);
      return false;
    }
  };

  // Bỏ theo dõi truyện
  const unfollowComic = async (uid, comicId) => {
    if (!uid || !comicId) return false;
    try {
      await removeFollow(uid, comicId);
      return true;
    } catch (error) {
      console.error("Lỗi khi bỏ theo dõi:", error);
      return false;
    }
  };

  // Lưu vào lịch sử đọc
  const recordHistory = async (uid, comic) => {
    if (!uid || !comic) return false;
    try {
      await saveReadingHistory(uid, comic);
      return true;
    } catch (error) {
      console.error("Lỗi khi lưu lịch sử:", error);
      return false;
    }
  };

  const isAdmin = role === "admin";

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        const userRole = await fetchRole(currentUser.uid);
        setRole(userRole);
      } else {
        setUser(null);
        setRole(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const value = {
    user,
    role,
    isAdmin,
    loading,
    register,
    login,
    loginWithGoogle,
    logout,
    isFollowing,
    followComic,
    unfollowComic,
    recordHistory,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

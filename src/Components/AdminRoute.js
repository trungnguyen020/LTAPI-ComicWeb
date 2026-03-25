// src/Components/AdminRoute.js
// Bảo vệ trang admin - chỉ cho vào nếu role là "admin"
// Nếu chưa đăng nhập → redirect về /login
// Nếu đăng nhập nhưng không phải admin → redirect về /

import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const AdminRoute = ({ children }) => {
  const { user, isAdmin, loading } = useAuth();

  if (loading) return null; // Đang load thì chờ

  if (!user) return <Navigate to="/login" replace />;

  if (!isAdmin) return <Navigate to="/" replace />;

  return children;
};

export default AdminRoute;

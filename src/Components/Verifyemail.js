import React, { useState } from "react";
import { Helmet } from "react-helmet";
import { sendEmailVerification } from "firebase/auth";
import { useAuth } from "../context/AuthContext";
import { Link } from "react-router-dom";
import "../css/Auth.css";

const VerifyEmail = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const handleResend = async () => {
    setLoading(true);
    try {
      await sendEmailVerification(user);
      setSent(true);
      setMessage({ type: "success", text: "✅ Email xác thực đã được gửi lại!" });
      setTimeout(() => setMessage({ type: "", text: "" }), 4000);
    } catch (error) {
      setMessage({ type: "danger", text: `❌ Lỗi: ${error.message}` });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>Xác Thực Email - TruyenHay.cc</title>
      </Helmet>

      <div className="auth-blob auth-blob-1" />
      <div className="auth-blob auth-blob-2" />
      <div className="auth-blob auth-blob-3" />

      <div className="auth-page">
        <div className="auth-card">
          <div className="auth-stripe" />
          <div className="auth-body">

            {/* Icon */}
            <div className="auth-icon-wrap">
              <div className="auth-icon auth-icon-teal">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                  <polyline points="22 4 12 14.01 9 11.01"/>
                </svg>
              </div>
            </div>

            <h3 className="auth-heading">Xác Thực Email</h3>
            <p className="auth-subheading">Vui lòng xác thực địa chỉ email của bạn</p>

            {message.text && (
              <div className={message.type === "success" ? "auth-alert-success" : "auth-alert-danger"}>
                <span>{message.text}</span>
                <button className="auth-alert-close" onClick={() => setMessage({ type: "", text: "" })}>×</button>
              </div>
            )}

            {/* Info box */}
            <div className="auth-info-box">
              <div className="auth-info-row">
                <span className="auth-info-label">Email</span>
                <span className="auth-info-value">{user?.email}</span>
              </div>
              <div className="auth-info-row">
                <span className="auth-info-label">Trạng thái</span>
                <span className={user?.emailVerified ? "auth-badge-success" : "auth-badge-warning"}>
                  {user?.emailVerified ? "✓ Đã xác thực" : "⏳ Chưa xác thực"}
                </span>
              </div>
            </div>

            {!user?.emailVerified && (
              <div className="auth-notice">
                Chúng tôi đã gửi email xác thực đến hộp thư của bạn.<br />
                Nhấn vào link trong email để hoàn tất xác thực.
              </div>
            )}

            {user?.emailVerified ? (
              <Link to="/" className="auth-btn" style={{ display: "flex", alignItems: "center", justifyContent: "center", textDecoration: "none" }}>
                🏠 Về Trang Chủ
              </Link>
            ) : (
              <button
                className="auth-btn auth-btn-outline"
                onClick={handleResend}
                disabled={loading || sent}
              >
                {loading ? (
                  <><span className="auth-spinner" /> Đang gửi...</>
                ) : sent ? "📨 Đã gửi lại!" : "🔄 Gửi Lại Email Xác Thực"}
              </button>
            )}

            <div className="auth-footer">
              <Link to="/profile" className="auth-link">← Về trang cá nhân</Link>
            </div>

          </div>
        </div>
      </div>
    </>
  );
};

export default VerifyEmail;
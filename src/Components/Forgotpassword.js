import React, { useState } from "react";
import { Helmet } from "react-helmet";
import { sendPasswordResetEmail } from "firebase/auth";
import { auth } from "../firebase";
import { Link } from "react-router-dom";
import "../css/Auth.css";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, email);
      setSent(true);
    } catch (error) {
      setMessage({ type: "danger", text: `❌ Lỗi: ${error.message}` });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>Quên Mật Khẩu - TruyenHay.cc</title>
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
              <div className="auth-icon auth-icon-purple">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="4" width="20" height="16" rx="2"/>
                  <path d="M22 7L12 13 2 7"/>
                </svg>
              </div>
            </div>

            <h3 className="auth-heading">Quên Mật Khẩu</h3>
            <p className="auth-subheading">
              {sent ? "Kiểm tra hộp thư của bạn" : "Nhập email để nhận link đặt lại mật khẩu"}
            </p>

            {sent ? (
              <div className="auth-success-box">
                <div className="auth-success-icon">✓</div>
                <p className="auth-success-title">Email đã được gửi!</p>
                <p className="auth-success-desc">
                  Chúng tôi đã gửi link đặt lại mật khẩu đến <strong>{email}</strong>.<br />
                  Vui lòng kiểm tra hộp thư (kể cả thư mục spam).
                </p>
                <button className="auth-btn" onClick={() => { setSent(false); setEmail(""); }}>
                  Gửi lại email
                </button>
              </div>
            ) : (
              <>
                {message.text && (
                  <div className="auth-alert-danger">
                    <span>{message.text}</span>
                    <button className="auth-alert-close" onClick={() => setMessage({ type: "", text: "" })}>×</button>
                  </div>
                )}
                <form onSubmit={handleSubmit}>
                  <div className="auth-field">
                    <label className="auth-label">📧 Email</label>
                    <input
                      type="email"
                      placeholder="Nhập địa chỉ email của bạn"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      disabled={loading}
                      className="auth-input"
                    />
                  </div>
                  <button type="submit" disabled={loading || !email} className="auth-btn">
                    {loading ? (
                      <><span className="auth-spinner" /> Đang gửi...</>
                    ) : "📨 Gửi Link Đặt Lại"}
                  </button>
                </form>
              </>
            )}

            <div className="auth-footer">
              <Link to="/login" className="auth-link">← Quay lại đăng nhập</Link>
            </div>

          </div>
        </div>
      </div>
    </>
  );
};

export default ForgotPassword;
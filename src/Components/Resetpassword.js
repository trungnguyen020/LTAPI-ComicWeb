import React, { useState } from "react";
import { Helmet } from "react-helmet";
import { confirmPasswordReset } from "firebase/auth";
import { auth } from "../firebase";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import "../css/Auth.css";

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const oobCode = searchParams.get("oobCode"); // Firebase gửi code qua URL
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setMessage({ type: "danger", text: "❌ Mật khẩu xác nhận không khớp!" });
      return;
    }
    if (password.length < 6) {
      setMessage({ type: "danger", text: "❌ Mật khẩu phải có ít nhất 6 ký tự!" });
      return;
    }
    setLoading(true);
    try {
      await confirmPasswordReset(auth, oobCode, password);
      setDone(true);
      setTimeout(() => navigate("/login"), 3000);
    } catch (error) {
      setMessage({ type: "danger", text: `❌ Link đã hết hạn hoặc không hợp lệ. Vui lòng yêu cầu lại.` });
    } finally {
      setLoading(false);
    }
  };

  const strength = password.length === 0 ? 0
    : password.length < 6 ? 1
    : password.length < 10 ? 2
    : 3;
  const strengthLabel = ["", "Yếu", "Trung bình", "Mạnh"];
  const strengthColor = ["", "#ef4444", "#f59e0b", "#22c55e"];

  return (
    <>
      <Helmet>
        <title>Đặt Lại Mật Khẩu - TruyenHay.cc</title>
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
              <div className="auth-icon auth-icon-coral">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                </svg>
              </div>
            </div>

            <h3 className="auth-heading">Đặt Lại Mật Khẩu</h3>
            <p className="auth-subheading">
              {done ? "Mật khẩu đã được cập nhật" : "Tạo mật khẩu mới cho tài khoản của bạn"}
            </p>

            {done ? (
              <div className="auth-success-box">
                <div className="auth-success-icon">✓</div>
                <p className="auth-success-title">Thành công!</p>
                <p className="auth-success-desc">
                  Mật khẩu đã được đặt lại. Bạn sẽ được chuyển đến trang đăng nhập sau 3 giây...
                </p>
                <Link to="/login" className="auth-btn" style={{ display: "flex", alignItems: "center", justifyContent: "center", textDecoration: "none" }}>
                  🔑 Đăng Nhập Ngay
                </Link>
              </div>
            ) : !oobCode ? (
              <div className="auth-alert-danger">
                <span>❌ Link không hợp lệ. Vui lòng yêu cầu đặt lại mật khẩu lại.</span>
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
                    <label className="auth-label">🔒 Mật Khẩu Mới</label>
                    <div className="auth-input-wrap">
                      <input
                        type={showPassword ? "text" : "password"}
                        placeholder="Nhập mật khẩu mới"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        disabled={loading}
                        className="auth-input"
                      />
                      <button type="button" className="auth-eye" onClick={() => setShowPassword(!showPassword)}>
                        {showPassword ? "🙈" : "👁️"}
                      </button>
                    </div>
                    {/* Strength bar */}
                    {password.length > 0 && (
                      <div className="auth-strength">
                        <div className="auth-strength-bars">
                          {[1, 2, 3].map(i => (
                            <div key={i} className="auth-strength-bar" style={{ background: i <= strength ? strengthColor[strength] : "#e5e7eb" }} />
                          ))}
                        </div>
                        <span className="auth-strength-label" style={{ color: strengthColor[strength] }}>
                          {strengthLabel[strength]}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="auth-field">
                    <label className="auth-label">🔒 Xác Nhận Mật Khẩu</label>
                    <div className="auth-input-wrap">
                      <input
                        type={showPassword ? "text" : "password"}
                        placeholder="Nhập lại mật khẩu mới"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                        disabled={loading}
                        className={`auth-input ${confirmPassword && confirmPassword !== password ? "auth-input-error" : ""}`}
                      />
                    </div>
                    {confirmPassword && confirmPassword !== password && (
                      <p className="auth-hint-error">Mật khẩu không khớp</p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={loading || !password || !confirmPassword}
                    className="auth-btn"
                  >
                    {loading ? (
                      <><span className="auth-spinner" /> Đang cập nhật...</>
                    ) : "💾 Đặt Lại Mật Khẩu"}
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

export default ResetPassword;
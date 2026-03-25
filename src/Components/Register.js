// src/Components/Register.js
import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate, Link } from "react-router-dom";
import { Container, Form, Button, Alert, Spinner } from "react-bootstrap";

const Register = () => {
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { register, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  // Đăng ký bằng email/password
  const handleRegister = async (e) => {
    e.preventDefault();

    // Validate
    if (!displayName || !email || !password || !confirmPassword) {
      setError("Vui lòng nhập đầy đủ thông tin!");
      return;
    }
    if (password !== confirmPassword) {
      setError("Mật khẩu xác nhận không khớp!");
      return;
    }
    if (password.length < 8) {
      setError("Mật khẩu phải có ít nhất 8 ký tự!");
      return;
    }
    if (!agree) {
      setError("Vui lòng đồng ý với điều khoản sử dụng!");
      return;
    }

    try {
      setError("");
      setLoading(true);
      await register(email, password, displayName);
      navigate("/"); // Đăng ký xong về trang chủ
    } catch (err) {
      switch (err.code) {
        case "auth/email-already-in-use":
          setError("Email này đã được sử dụng!");
          break;
        case "auth/invalid-email":
          setError("Email không hợp lệ!");
          break;
        case "auth/weak-password":
          setError("Mật khẩu quá yếu, hãy dùng ít nhất 8 ký tự!");
          break;
        default:
          setError("Đăng ký thất bại, vui lòng thử lại!");
      }
    } finally {
      setLoading(false);
    }
  };

  // Đăng ký / đăng nhập bằng Google
  const handleGoogle = async () => {
    try {
      setError("");
      setLoading(true);
      await loginWithGoogle();
      navigate("/");
    } catch (err) {
      setError("Đăng nhập Google thất bại!");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        background: "#f5f5f5",
        padding: "2rem 0",
      }}
    >
      <Container>
        <div
          style={{
            maxWidth: "420px",
            margin: "0 auto",
            background: "#fff",
            borderRadius: "12px",
            boxShadow: "0 2px 16px rgba(0,0,0,0.08)",
            overflow: "hidden",
          }}
        >
          {/* Header */}
          <div
            style={{
              background: "#1a1a2e",
              padding: "2rem",
              textAlign: "center",
            }}
          >
            <h2
              style={{
                color: "#fff",
                fontWeight: "800",
                fontSize: "28px",
                margin: 0,
                letterSpacing: "2px",
              }}
            >
              Truyenhay<span style={{ color: "#ff6b6b" }}>.cc</span>
            </h2>
            <p style={{ color: "#aaa", fontSize: "13px", margin: "6px 0 0" }}>
              Tạo tài khoản miễn phí
            </p>
          </div>

          {/* Form */}
          <div style={{ padding: "2rem" }}>
            {error && (
              <Alert variant="danger" style={{ fontSize: "14px" }}>
                {error}
              </Alert>
            )}

            <Form onSubmit={handleRegister}>
              <Form.Group className="mb-3">
                <Form.Label style={{ fontWeight: "600", fontSize: "14px" }}>
                  Tên hiển thị
                </Form.Label>
                <Form.Control
                  type="text"
                  placeholder="Tên của bạn"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  style={{ borderRadius: "8px", padding: "10px 14px" }}
                />
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label style={{ fontWeight: "600", fontSize: "14px" }}>
                  Email
                </Form.Label>
                <Form.Control
                  type="email"
                  placeholder="email@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={{ borderRadius: "8px", padding: "10px 14px" }}
                />
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label style={{ fontWeight: "600", fontSize: "14px" }}>
                  Mật khẩu
                </Form.Label>
                <Form.Control
                  type="password"
                  placeholder="Ít nhất 8 ký tự"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{ borderRadius: "8px", padding: "10px 14px" }}
                />
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label style={{ fontWeight: "600", fontSize: "14px" }}>
                  Xác nhận mật khẩu
                </Form.Label>
                <Form.Control
                  type="password"
                  placeholder="Nhập lại mật khẩu"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  style={{ borderRadius: "8px", padding: "10px 14px" }}
                />
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Check
                  type="checkbox"
                  id="agree"
                  checked={agree}
                  onChange={(e) => setAgree(e.target.checked)}
                  label={
                    <span style={{ fontSize: "13px", color: "#666" }}>
                      Tôi đồng ý với{" "}
                      <span style={{ color: "#ff6b6b", fontWeight: "600" }}>
                        điều khoản sử dụng
                      </span>
                    </span>
                  }
                />
              </Form.Group>

              <Button
                type="submit"
                disabled={loading}
                style={{
                  width: "100%",
                  background: "#ff6b6b",
                  border: "none",
                  borderRadius: "8px",
                  padding: "11px",
                  fontWeight: "700",
                  fontSize: "15px",
                }}
              >
                {loading ? (
                  <>
                    <Spinner animation="border" size="sm" className="me-2" />
                    Đang tạo tài khoản...
                  </>
                ) : (
                  "Tạo tài khoản"
                )}
              </Button>
            </Form>

            {/* Divider */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                margin: "1.2rem 0",
                color: "#999",
                fontSize: "13px",
              }}
            >
              <div style={{ flex: 1, height: "1px", background: "#e0e0e0" }} />
              hoặc
              <div style={{ flex: 1, height: "1px", background: "#e0e0e0" }} />
            </div>

            {/* Nút Google */}
            <Button
              variant="outline-secondary"
              onClick={handleGoogle}
              disabled={loading}
              style={{
                width: "100%",
                borderRadius: "8px",
                padding: "10px",
                fontWeight: "600",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24">
                <path fill="#EA4335" d="M5.26 9.77A7.17 7.17 0 0 1 12 4.8c1.73 0 3.29.62 4.51 1.63L20.1 2.84A11.96 11.96 0 0 0 12 0C7.31 0 3.25 2.7 1.27 6.63l3.99 3.14z"/>
                <path fill="#34A853" d="M16.04 18.01A7.16 7.16 0 0 1 12 19.2c-2.9 0-5.4-1.73-6.61-4.25l-4.02 3.1A11.96 11.96 0 0 0 12 24c3.24 0 6.17-1.17 8.4-3.09l-4.36-2.9z"/>
                <path fill="#FBBC05" d="M5.39 14.95A7.19 7.19 0 0 1 4.8 12c0-1.03.17-2.02.48-2.95L1.27 6.63A11.94 11.94 0 0 0 0 12c0 1.93.46 3.75 1.27 5.37l4.12-2.42z"/>
                <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.43 3.57l4.36 2.9C22.6 19.01 23.49 15.8 23.49 12.27z"/>
              </svg>
              Tiếp tục với Google
            </Button>

            <p
              style={{
                textAlign: "center",
                fontSize: "14px",
                color: "#666",
                marginTop: "1.5rem",
                marginBottom: 0,
              }}
            >
              Đã có tài khoản?{" "}
              <Link
                to="/login"
                style={{ color: "#ff6b6b", fontWeight: "700" }}
              >
                Đăng nhập
              </Link>
            </p>
          </div>
        </div>
      </Container>
    </div>
  );
};

export default Register;
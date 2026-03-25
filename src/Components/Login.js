import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate, Link } from "react-router-dom";
import { Container, Form, Button, Alert, Spinner } from "react-bootstrap";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../firebase";

const Login = () => {
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [error, setError]       = useState("");
  const [loading, setLoading]   = useState(false);

  const { login, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!email || !password) { setError("Vui lòng nhập đầy đủ thông tin!"); return; }
    try {
      setError("");
      setLoading(true);
      const result = await login(email, password);
      const userDoc = await getDoc(doc(db, "users", result.user.uid));
      const role = userDoc.exists() ? userDoc.data().role : "user";
      navigate(role === "admin" ? "/admin" : "/");
    } catch (err) {
      if (err.message?.startsWith("BAN:")) { setError(err.message.replace("BAN:", "🔒 ")); return; }
      switch (err.code) {
        case "auth/user-not-found":     setError("Email không tồn tại!"); break;
        case "auth/wrong-password":     setError("Mật khẩu không đúng!"); break;
        case "auth/invalid-email":      setError("Email không hợp lệ!"); break;
        case "auth/invalid-credential": setError("Email hoặc mật khẩu không đúng!"); break;
        case "auth/too-many-requests":  setError("Quá nhiều lần thử, vui lòng thử lại sau!"); break;
        default: setError("Đăng nhập thất bại, vui lòng thử lại!");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    try {
      setError("");
      setLoading(true);
      const result = await loginWithGoogle();
      const userDoc = await getDoc(doc(db, "users", result.user.uid));
      const role = userDoc.exists() ? userDoc.data().role : "user";
      navigate(role === "admin" ? "/admin" : "/");
    } catch (err) {
      if (err.message?.startsWith("BAN:")) { setError(err.message.replace("BAN:", "🔒 ")); return; }
      setError("Đăng nhập Google thất bại!");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", background: "#f5f5f5" }}>
      <Container>
        <div style={{ maxWidth: "420px", margin: "0 auto", background: "#fff", borderRadius: "12px", boxShadow: "0 2px 16px rgba(0,0,0,0.08)", overflow: "hidden" }}>

          {/* Header */}
          <div style={{ background: "#1a1a2e", padding: "2rem", textAlign: "center" }}>
            <h2 style={{ color: "#fff", fontWeight: "800", fontSize: "28px", margin: 0, letterSpacing: "2px" }}>
              truyenhay<span style={{ color: "#ff6b6b" }}>.cc</span>
            </h2>
            <p style={{ color: "#aaa", fontSize: "13px", margin: "6px 0 0" }}>Đăng nhập để tiếp tục đọc truyện</p>
          </div>

          {/* Form */}
          <div style={{ padding: "2rem" }}>
            {error && (
              <Alert variant={error.startsWith("🔒") ? "warning" : "danger"} style={{ fontSize: "14px" }}>
                {error}
              </Alert>
            )}

            <Form onSubmit={handleLogin}>
              <Form.Group className="mb-3">
                <Form.Label style={{ fontWeight: "600", fontSize: "14px" }}>Email</Form.Label>
                <Form.Control
                  type="email"
                  placeholder="email@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  style={{ borderRadius: "8px", padding: "10px 14px" }}
                />
              </Form.Group>

              <Form.Group className="mb-1">
                <Form.Control
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={{ borderRadius: "8px", padding: "10px 14px" }}
                />
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                  <Form.Label style={{ fontWeight: "600", fontSize: "14px", margin: 0 }}>Mật khẩu</Form.Label>
                  {/* ── NÚT QUÊN MẬT KHẨU ── */}
                  <Link
                    to="/forgot-password"
                    style={{ fontSize: "12px", color: "#ff6b6b", fontWeight: "600", textDecoration: "none" }}
                  >
                    Quên mật khẩu?
                  </Link>
                </div>
              </Form.Group>

              <Button
                type="submit"
                disabled={loading}
                style={{ width: "100%", background: "#ff6b6b", border: "none", borderRadius: "8px", padding: "11px", fontWeight: "700", fontSize: "15px", marginTop: "16px" }}
              >
                {loading
                  ? <><Spinner animation="border" size="sm" className="me-2" />Đang đăng nhập...</>
                  : "Đăng nhập"}
              </Button>
            </Form>

            {/* Divider */}
            <div style={{ display: "flex", alignItems: "center", gap: "12px", margin: "1.2rem 0", color: "#999", fontSize: "13px" }}>
              <div style={{ flex: 1, height: "1px", background: "#e0e0e0" }} />hoặc
              <div style={{ flex: 1, height: "1px", background: "#e0e0e0" }} />
            </div>

            <Button
              variant="outline-secondary"
              onClick={handleGoogle}
              disabled={loading}
              style={{ width: "100%", borderRadius: "8px", padding: "10px", fontWeight: "600", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24">
                <path fill="#EA4335" d="M5.26 9.77A7.17 7.17 0 0 1 12 4.8c1.73 0 3.29.62 4.51 1.63L20.1 2.84A11.96 11.96 0 0 0 12 0C7.31 0 3.25 2.7 1.27 6.63l3.99 3.14z"/>
                <path fill="#34A853" d="M16.04 18.01A7.16 7.16 0 0 1 12 19.2c-2.9 0-5.4-1.73-6.61-4.25l-4.02 3.1A11.96 11.96 0 0 0 12 24c3.24 0 6.17-1.17 8.4-3.09l-4.36-2.9z"/>
                <path fill="#FBBC05" d="M5.39 14.95A7.19 7.19 0 0 1 4.8 12c0-1.03.17-2.02.48-2.95L1.27 6.63A11.94 11.94 0 0 0 0 12c0 1.93.46 3.75 1.27 5.37l4.12-2.42z"/>
                <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.43 3.57l4.36 2.9C22.6 19.01 23.49 15.8 23.49 12.27z"/>
              </svg>
              Tiếp tục với Google
            </Button>

            <p style={{ textAlign: "center", fontSize: "14px", color: "#666", marginTop: "1.5rem", marginBottom: 0 }}>
              Chưa có tài khoản?{" "}
              <Link to="/register" style={{ color: "#ff6b6b", fontWeight: "700" }}>Đăng ký ngay</Link>
            </p>
          </div>
        </div>
      </Container>
    </div>
  );
};

export default Login;
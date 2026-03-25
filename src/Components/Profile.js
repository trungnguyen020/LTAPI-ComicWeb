import React, { useState } from "react";
import { Container, Row, Col, Button, Form, Alert, Spinner } from "react-bootstrap";
import { Helmet } from "react-helmet";
import { useAuth } from "../context/AuthContext";
import Menu from "./include/Menu";
import { updateProfile } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
import { db } from "../firebase";
import { Link } from "react-router-dom";
import "../css/Profile.css";

const Profile = () => {
  const { user } = useAuth();
  const [displayName, setDisplayName] = useState(user?.displayName || "");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const isEmailProvider = user?.providerData?.[0]?.providerId === "password";
  const initial =
    user?.displayName?.charAt(0).toUpperCase() ||
    user?.email?.charAt(0).toUpperCase();

  const handleEditProfile = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (displayName !== user?.displayName) {
        await updateProfile(user, { displayName });
      }
      await setDoc(doc(db, "users", user.uid), { displayName }, { merge: true });
      setMessage({ type: "success", text: "✅ Cập nhật thông tin thành công!" });
      setTimeout(() => setMessage({ type: "", text: "" }), 3000);
    } catch (error) {
      setMessage({ type: "danger", text: `❌ Lỗi: ${error.message}` });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Helmet>
        <title>Trang Cá Nhân - TruyenHay.cc</title>
      </Helmet>

      <Menu />

      {/* Banner */}
      <div className="profile-banner">
        <div className="profile-banner-overlay" />
        <span className="profile-banner-label">TruyenHay.cc</span>
      </div>

      <Container>
        <Row className="justify-content-center">
          <Col lg={6} md={8}>

            {/* Avatar section */}
            <div className="profile-av-section">
              <div className="profile-av-ring">
                {user?.photoURL ? (
                  <img src={user.photoURL} alt="Avatar" className="profile-av-img" />
                ) : (
                  <div className="profile-av-initial">{initial}</div>
                )}
              </div>
              <div className="profile-av-name">{user?.displayName || "Chưa đặt tên"}</div>
              <div className="profile-av-badge">
                <svg width="7" height="7" viewBox="0 0 7 7">
                  <circle cx="3.5" cy="3.5" r="3" fill="#7c3aed" />
                </svg>
                Tài khoản đang hoạt động
              </div>
            </div>

            {/* Form card */}
            <div className="profile-form-card">
              <div className="profile-section-title">Thông tin cá nhân</div>

              {message.text && (
                <Alert
                  variant={message.type}
                  onClose={() => setMessage({ type: "", text: "" })}
                  dismissible
                  style={{ fontSize: "13px", borderRadius: "10px" }}
                >
                  {message.text}
                </Alert>
              )}

              <Form onSubmit={handleEditProfile}>
                <Form.Group className="mb-3">
                  <Form.Label className="profile-field-label">Tên Hiển Thị</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="Nhập tên của bạn"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    disabled={loading}
                    maxLength={50}
                    className="profile-input"
                  />
                  <Form.Text className="profile-hint">
                    {displayName.length}/50 ký tự
                  </Form.Text>
                </Form.Group>

                <div className="d-grid gap-2">
                  <Button
                    type="submit"
                    disabled={loading || displayName === user?.displayName}
                    className="profile-btn-save"
                    size="lg"
                  >
                    {loading
                      ? <><Spinner as="span" animation="border" size="sm" className="me-2" />Đang cập nhật...</>
                      : "Lưu Thay Đổi"}
                  </Button>

                  {isEmailProvider && (
                    <Link to="/forgot-password">
                      <Button variant="outline-secondary" className="fw-bold py-2 w-100" size="lg">
                        Đổi Mật Khẩu
                      </Button>
                    </Link>
                  )}
                </div>
              </Form>
            </div>

          </Col>
        </Row>
      </Container>
    </>
  );
};

export default Profile;
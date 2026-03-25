// src/Components/AdminPage.js
import { useCallback, useEffect, useState } from "react";
import {
  collection, getDocs, doc,
  updateDoc, deleteDoc
} from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import { Container, Table, Badge, Button, Spinner, Alert, Modal, Form } from "react-bootstrap";

const BAN_OPTIONS = [
  { label: "15 phút", value: 15 * 60 * 1000 },
  { label: "30 phút", value: 30 * 60 * 1000 },
  { label: "1 giờ",   value: 60 * 60 * 1000 },
  { label: "24 giờ",  value: 24 * 60 * 60 * 1000 },
];

const AdminPage = () => {
  const [activeTab, setActiveTab]   = useState("users");
  const [users, setUsers]           = useState([]);
  const [loading, setLoading]       = useState(true);
  const [message, setMessage]       = useState({ text: "", type: "success" });

  // Ban modal
  const [showBanModal, setShowBanModal]   = useState(false);
  const [selectedUser, setSelectedUser]   = useState(null);
  const [banDuration, setBanDuration]     = useState(BAN_OPTIONS[0].value);

  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const showMsg = useCallback((text, type = "success") => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: "", type: "success" }), 3000);
  }, []);

  // ── Users ──────────────────────────────────────────
  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const snap = await getDocs(collection(db, "users"));
      setUsers(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    } catch { showMsg("Lỗi tải users!", "danger"); }
    finally { setLoading(false); }
  }, [showMsg]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleToggleRole = async (userId, currentRole) => {
    const newRole = currentRole === "admin" ? "user" : "admin";
    try {
      await updateDoc(doc(db, "users", userId), { role: newRole });
      showMsg("Đổi role thành công!");
      fetchUsers();
    } catch { showMsg("Lỗi đổi role!", "danger"); }
  };

  // Xóa user
  const handleDeleteUser = async (userId, email) => {
    if (!window.confirm(`Xóa ${email}?`)) return;
    try {
      await deleteDoc(doc(db, "users", userId));
      showMsg("Đã xóa user!");
      fetchUsers();
    } catch { showMsg("Lỗi xóa user!", "danger"); }
  };

  // Ban
  const openBanModal = (u) => { setSelectedUser(u); setBanDuration(BAN_OPTIONS[0].value); setShowBanModal(true); };
  const handleBan = async () => {
    const banUntil = new Date(Date.now() + banDuration).toISOString();
    try {
      await updateDoc(doc(db, "users", selectedUser.id), { banned: true, banUntil });
      const label = BAN_OPTIONS.find((o) => o.value === banDuration)?.label;
      showMsg(`Đã ban ${selectedUser.email} trong ${label}!`);
      setShowBanModal(false);
      fetchUsers();
    } catch { showMsg("Lỗi ban!", "danger"); }
  };

  // Gỡ ban
  const handleUnban = async (userId, email) => {
    try {
      await updateDoc(doc(db, "users", userId), { banned: false, banUntil: null });
      showMsg(`Đã gỡ ban ${email}!`);
      fetchUsers();
    } catch { showMsg("Lỗi gỡ ban!", "danger"); }
  };

  const isBanned = (u) => u.banned && u.banUntil && new Date(u.banUntil) > new Date();
  const getBanLeft = (banUntil) => {
    const diff  = new Date(banUntil) - new Date();
    const mins  = Math.floor(diff / 60000);
    const hours = Math.floor(mins / 60);
    return hours > 0 ? `Còn ${hours}h ${mins % 60}p` : `Còn ${mins}p`;
  };

  const handleLogout = async () => { await logout(); navigate("/"); };

  // ── TAB STYLE ──────────────────────────────────────
  const tabStyle = (t) => ({
    padding: "10px 24px", cursor: "pointer", fontWeight: "600", fontSize: "14px",
    borderBottom: activeTab === t ? "2px solid #ff6b6b" : "2px solid transparent",
    color: activeTab === t ? "#ff6b6b" : "#666",
    background: "none", border: "none", outline: "none",
  });

  return (
    <div style={{ minHeight: "100vh", background: "#f5f5f5" }}>
      {/* Header */}
      <div style={{ background: "#1a1a2e", padding: "1rem 2rem", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <h4 style={{ color: "#fff", margin: 0, fontWeight: "800", letterSpacing: "1px" }}>
          O<span style={{ color: "#ff6b6b" }}>TRUYEN</span>{" "}
          <span style={{ fontSize: "14px", color: "#aaa", fontWeight: "400" }}>Admin Panel</span>
        </h4>
        <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
          <span style={{ color: "#aaa", fontSize: "14px" }}>{user?.email}</span>
          <Button size="sm" variant="outline-light" onClick={() => navigate("/")}>Về trang chủ</Button>
          <Button size="sm" style={{ background: "#ff6b6b", border: "none" }} onClick={handleLogout}>Đăng xuất</Button>
        </div>
      </div>

      <Container className="py-4">
        {/* Stats */}
        <div style={{ display: "flex", gap: "16px", marginBottom: "2rem", flexWrap: "wrap" }}>
          {[
            { label: "Tổng users",    value: users.length,                                 color: "#1a1a2e" },
            { label: "Admin",         value: users.filter((u) => u.role === "admin").length, color: "#ff6b6b" },
            { label: "User thường",   value: users.filter((u) => u.role !== "admin").length, color: "#0d6efd" },
            { label: "Đang bị ban",   value: users.filter((u) => isBanned(u)).length,        color: "#dc3545" },
          ].map((s) => (
            <div key={s.label} style={{ background: "#fff", borderRadius: "10px", padding: "1rem 1.5rem", boxShadow: "0 2px 8px rgba(0,0,0,0.07)", flex: 1, minWidth: "120px" }}>
              <div style={{ fontSize: "12px", color: "#888", marginBottom: "4px" }}>{s.label}</div>
              <div style={{ fontSize: "26px", fontWeight: "700", color: s.color }}>{s.value}</div>
            </div>
          ))}
        </div>

        {message.text && <Alert variant={message.type} style={{ fontSize: "14px" }}>{message.text}</Alert>}

        {/* Tabs */}
        <div style={{ background: "#fff", borderRadius: "10px", boxShadow: "0 2px 8px rgba(0,0,0,0.07)", overflow: "hidden" }}>
          <div style={{ display: "flex", borderBottom: "1px solid #f0f0f0", padding: "0 1rem" }}>
            <button style={tabStyle("users")}   onClick={() => setActiveTab("users")}>👥 Người dùng</button>
          </div>

          {/* ── TAB USERS ── */}
          {activeTab === "users" && (
            loading ? (
              <div style={{ textAlign: "center", padding: "3rem" }}><Spinner animation="border" style={{ color: "#ff6b6b" }} /></div>
            ) : (
              <Table hover responsive style={{ margin: 0 }}>
                <thead style={{ background: "#f8f9fa" }}>
                  <tr>
                    {["Tên", "Email", "Role", "Trạng thái", "Thao tác"].map((h) => (
                      <th key={h} style={{ padding: "12px 16px", fontSize: "13px", fontWeight: "600", color: "#666" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {users.length === 0 ? (
                    <tr><td colSpan={5} style={{ textAlign: "center", padding: "2rem", color: "#888" }}>Chưa có user nào</td></tr>
                  ) : users.map((u) => (
                    <tr key={u.id} style={{ opacity: isBanned(u) ? 0.7 : 1 }}>
                      <td style={{ padding: "12px 16px", verticalAlign: "middle" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                          <div style={{ width: 34, height: 34, borderRadius: "50%", background: u.role === "admin" ? "#ff6b6b" : "#0d6efd", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "700", fontSize: 14, flexShrink: 0 }}>
                            {(u.displayName || u.email || "U").charAt(0).toUpperCase()}
                          </div>
                          <span style={{ fontWeight: "600", fontSize: "14px" }}>{u.displayName || "Chưa đặt tên"}</span>
                        </div>
                      </td>
                      <td style={{ padding: "12px 16px", verticalAlign: "middle", fontSize: "14px", color: "#555" }}>{u.email}</td>
                      <td style={{ padding: "12px 16px", verticalAlign: "middle" }}>
                        <Badge bg={u.role === "admin" ? "danger" : "primary"} style={{ fontSize: "12px", padding: "5px 10px" }}>
                          {u.role === "admin" ? "Admin" : "User"}
                        </Badge>
                      </td>
                      <td style={{ padding: "12px 16px", verticalAlign: "middle" }}>
                        {isBanned(u) ? (
                          <div>
                            <Badge bg="danger" style={{ fontSize: "12px" }}>Bị ban</Badge>
                            <div style={{ fontSize: "11px", color: "#888", marginTop: "3px" }}>{getBanLeft(u.banUntil)}</div>
                          </div>
                        ) : (
                          <Badge bg="success" style={{ fontSize: "12px" }}>Bình thường</Badge>
                        )}
                      </td>
                      <td style={{ padding: "12px 16px", verticalAlign: "middle" }}>
                        {u.id === user?.uid ? (
                          <span style={{ fontSize: "12px", color: "#aaa" }}>Tài khoản của bạn</span>
                        ) : (
                          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                            <Button size="sm" variant={u.role === "admin" ? "outline-primary" : "outline-danger"}
                              onClick={() => handleToggleRole(u.id, u.role)} style={{ fontSize: "12px" }}>
                              {u.role === "admin" ? "Hạ User" : "Nâng Admin"}
                            </Button>
                            {isBanned(u) ? (
                              <Button size="sm" variant="outline-success" onClick={() => handleUnban(u.id, u.email)} style={{ fontSize: "12px" }}>Gỡ ban</Button>
                            ) : (
                              <Button size="sm" variant="outline-warning" onClick={() => openBanModal(u)} style={{ fontSize: "12px" }}>Ban</Button>
                            )}
                            <Button size="sm" variant="outline-secondary" onClick={() => handleDeleteUser(u.id, u.email)} style={{ fontSize: "12px" }}>Xóa</Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )
          )}
        </div>
      </Container>

      {/* Modal Ban */}
      <Modal show={showBanModal} onHide={() => setShowBanModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title style={{ fontSize: "16px", fontWeight: "700" }}>Ban người dùng</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p style={{ fontSize: "14px", color: "#555", marginBottom: "1rem" }}>
            Bạn đang ban: <strong>{selectedUser?.email}</strong>
          </p>
          <Form.Label style={{ fontWeight: "600", fontSize: "14px" }}>Chọn thời gian ban</Form.Label>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "8px" }}>
            {BAN_OPTIONS.map((opt) => (
              <div key={opt.value} onClick={() => setBanDuration(opt.value)}
                style={{
                  padding: "10px 20px", borderRadius: "8px", cursor: "pointer", fontSize: "14px",
                  border: `2px solid ${banDuration === opt.value ? "#ff6b6b" : "#e0e0e0"}`,
                  background: banDuration === opt.value ? "#fff0f0" : "#fff",
                  color: banDuration === opt.value ? "#ff6b6b" : "#555",
                  fontWeight: banDuration === opt.value ? "700" : "400",
                }}>
                {opt.label}
              </div>
            ))}
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowBanModal(false)}>Hủy</Button>
          <Button style={{ background: "#ff6b6b", border: "none", fontWeight: "600" }} onClick={handleBan}>Xác nhận ban</Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default AdminPage;
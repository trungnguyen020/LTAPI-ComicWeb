import axios from "axios";
import React, { useEffect, useState } from "react";
import {
  Button, Col, Container, Form, Nav, Navbar, NavDropdown, Row,
} from "react-bootstrap";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const Menu = () => {
  const navigate = useNavigate();
  const [getdata, setData] = useState([]);
  const items = getdata?.data?.items;
  const { user, logout } = useAuth();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await axios.get("https://otruyenapi.com/v1/api/the-loai");
        setData(response.data);
      } catch (error) {}
    };
    fetchData();
  }, []);

  const handleSearch = (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const query = formData.get("keyword");
    navigate(`/search?query=${query}`);
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/");
    } catch (error) {
      console.error("Đăng xuất thất bại:", error);
    }
  };

  const getAvatar = () => {
    if (user?.displayName) return user.displayName.charAt(0).toUpperCase();
    if (user?.email) return user.email.charAt(0).toUpperCase();
    return "U";
  };

  return (
    <div>
      <Navbar expand="md" className="bg-body-tertiary">
        <Container>
          <Navbar.Brand as={Link} to="/">TruyenHay.cc</Navbar.Brand>
          <Navbar.Toggle aria-controls="basic-navbar-nav" />
          <Navbar.Collapse id="basic-navbar-nav">
            <Nav className="me-auto">
              <Nav.Link as={Link} to="/trending/dang-phat-hanh">Đang Phát Hành</Nav.Link>
              <Nav.Link as={Link} to="/trending/hoan-thanh">Hoàn Thành</Nav.Link>
              <Nav.Link as={Link} to="/trending/sap-ra-mat">Sắp Ra Mắt</Nav.Link>
              <NavDropdown title="Thể loại" id="basic-nav-dropdown" className="genre-dropdown">
                {items && items.length > 0 ? (
                  items.map((item, index) => (
                    <NavDropdown.Item key={index} as={Link} to={`/genre/${item.slug}`}>
                      {item.name}
                    </NavDropdown.Item>
                  ))
                ) : (
                  <NavDropdown.Item as={Link} to="/">Newest</NavDropdown.Item>
                )}
              </NavDropdown>
            </Nav>

            {/* Tìm kiếm */}
            <Form inline autoComplete="off" method="get" onSubmit={handleSearch} className="me-3">
              <Row>
                <Col xs="auto">
                  <Form.Control type="text" name="keyword" placeholder="Tìm kiếm truyện..." className="mr-sm-2" />
                </Col>
                <Col xs="auto">
                  <Button type="submit">Tìm kiếm</Button>
                </Col>
              </Row>
            </Form>

            {/* Auth */}
            <Nav>
              {user ? (
                <NavDropdown
                  title={
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "8px", lineHeight: 1 }}>
                      {user?.photoURL ? (
                        <img
                          src={user.photoURL}
                          alt="avatar"
                          style={{ width: "30px", height: "30px", borderRadius: "50%", objectFit: "cover", display: "block", flexShrink: 0 }}
                        />
                      ) : (
                        <span style={{
                          width: "30px", height: "30px", borderRadius: "50%",
                          background: "#ff6b6b", color: "#fff",
                          display: "inline-flex", alignItems: "center", justifyContent: "center",
                          fontWeight: "700", fontSize: "13px", flexShrink: 0,
                        }}>
                          {getAvatar()}
                        </span>
                      )}
                      <span style={{ fontSize: "14px", maxWidth: "120px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {user.displayName || user.email}
                      </span>
                    </span>
                  }
                  id="user-dropdown"
                  align="end"
                >
                  <NavDropdown.Header>
                    <div style={{ fontSize: "13px", color: "#666" }}>{user.email}</div>
                  </NavDropdown.Header>
                  <NavDropdown.Divider />
                  <NavDropdown.Item as={Link} to="/profile">Trang cá nhân</NavDropdown.Item>
                  <NavDropdown.Item as={Link} to="/favorites">Truyện theo dõi</NavDropdown.Item>
                  <NavDropdown.Item as={Link} to="/history">Lịch sử đọc</NavDropdown.Item>
                  <NavDropdown.Divider />
                  <NavDropdown.Item onClick={handleLogout} style={{ color: "#ff6b6b", fontWeight: "600" }}>
                    🚪 Đăng xuất
                  </NavDropdown.Item>
                </NavDropdown>
              ) : (
                <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                  <Nav.Link as={Link} to="/login" style={{ fontWeight: "600", whiteSpace: "nowrap" }}>
                    Đăng nhập
                  </Nav.Link>
                  <Button as={Link} to="/register" size="sm" style={{ background: "#ff6b6b", border: "none", fontWeight: "600", whiteSpace: "nowrap" }}>
                    Đăng ký
                  </Button>
                </div>
              )}
            </Nav>
          </Navbar.Collapse>
        </Container>
      </Navbar>
    </div>
  );
};

export default Menu;
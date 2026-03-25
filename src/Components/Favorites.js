import React, { useEffect, useState } from "react";
import {
  Container,
  Row,
  Col,
  Card,
  Button,
  Alert,
  Spinner,
  Badge,
} from "react-bootstrap";
import { Helmet } from "react-helmet";
import { useAuth } from "../context/AuthContext";
import Menu from "./include/Menu";
import { Link } from "react-router-dom";
import {
  collection,
  getDocs,
  query,
  orderBy,
  deleteDoc,
  doc,
} from "firebase/firestore";
import { db } from "../firebase";

const Favorites = () => {
  const { user } = useAuth();
  const [favoritesList, setFavoritesList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Lấy danh sách truyện theo dõi từ Firestore
  useEffect(() => {
    if (!user) return;

    const fetchFavorites = async () => {
      try {
        setLoading(true);
        const favRef = collection(db, "users", user.uid, "following");
        const q = query(favRef, orderBy("followedAt", "desc"));
        const snapshot = await getDocs(q);

        const data = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));

        setFavoritesList(data);
      } catch (err) {
        console.error("Lỗi khi tải danh sách theo dõi:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchFavorites();
  }, [user]);

  // Bỏ theo dõi truyện
  const handleUnfollow = async (comicId) => {
    if (!window.confirm("Bạn có chắc muốn bỏ theo dõi truyện này?")) return;

    try {
      await deleteDoc(doc(db, "users", user.uid, "following", comicId));
      setFavoritesList(favoritesList.filter((item) => item.id !== comicId));
    } catch (err) {
      console.error("Lỗi khi bỏ theo dõi:", err);
    }
  };

  // Format ngày tháng
  const formatDate = (timestamp) => {
    if (!timestamp) return "";
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString("vi-VN", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  return (
    <>
      <Helmet>
        <title>Truyện Theo Dõi - TruyenHay.cc</title>
      </Helmet>
      <Container>
        <Menu />
        <Row className="mt-5">
          <Col>
            <div className="d-flex justify-content-between align-items-center mb-4">
              <h2 className="text-primary fw-bold mb-0">
                Truyện Theo Dõi
              </h2>
              <div>
                <Badge bg="secondary" className="fs-6">
                  {favoritesList.length} truyện
                </Badge>
              </div>
            </div>

            {error && (
              <Alert variant="danger" dismissible>
                Lỗi: {error}
              </Alert>
            )}

            {loading ? (
              <div className="text-center py-5">
                <Spinner animation="border" role="status">
                  <span className="visually-hidden">Đang tải...</span>
                </Spinner>
                <p className="mt-3">Đang tải truyện được theo dõi...</p>
              </div>
            ) : favoritesList.length === 0 ? (
              <Card className="text-center py-5">
                <Card.Body>
                  <h5 className="text-muted">Chưa theo dõi truyện nào</h5>
                  <p className="text-muted">
                    Bấm nút "Theo Dõi" trên truyện bạn yêu thích để thêm vào danh sách
                  </p>
                  <Link to="/" className="btn btn-primary">
                    🔍 Khám Phá Truyện
                  </Link>
                </Card.Body>
              </Card>
            ) : (
              <Row className="g-3">
                {favoritesList.map((item) => (
                  <Col lg={3} md={4} sm={6} key={item.id}>
                    <Card
                      className="h-100 shadow-sm hover-shadow"
                      style={{
                        cursor: "pointer",
                        transition: "all 0.3s",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.boxShadow =
                          "0 8px 16px rgba(0,0,0,0.2)";
                        e.currentTarget.style.transform = "translateY(-5px)";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.boxShadow =
                          "0 0.125rem 0.25rem rgba(0,0,0,0.075)";
                        e.currentTarget.style.transform = "translateY(0)";
                      }}
                    >
                      <Link
                        to={`/comics/${item.slug}`}
                        style={{ textDecoration: "none", color: "inherit" }}
                      >
                        <Card.Img
                          variant="top"
                          src={`https://img.otruyenapi.com/uploads/comics/${item.cover}`}
                          style={{
                            height: "250px",
                            objectFit: "cover",
                            borderRadius: "4px 4px 0 0",
                          }}
                          onError={(e) => {
                            e.target.src =
                              "https://via.placeholder.com/200x300?text=No+Image";
                          }}
                        />
                      </Link>
                      <Card.Body className="d-flex flex-column">
                        <Link
                          to={`/comics/${item.slug}`}
                          style={{
                            textDecoration: "none",
                            color: "inherit",
                          }}
                        >
                          <Card.Title
                            className="fs-6 fw-bold"
                            style={{
                              minHeight: "3rem",
                              display: "-webkit-box",
                              WebkitLineClamp: 2,
                              WebkitBoxOrient: "vertical",
                              overflow: "hidden",
                            }}
                          >
                            {item.title}
                          </Card.Title>
                        </Link>

                        <div className="mb-3">
                          <Badge bg="success">
                            {formatDate(item.followedAt)}
                          </Badge>
                        </div>

                        <div className="mt-auto d-grid gap-2">
                          <Link
                            to={`/comics/${item.slug}`}
                            className="btn btn-sm btn-primary"
                          >
                            Xem Chi Tiết
                          </Link>
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => handleUnfollow(item.id)}
                            className="fw-bold"
                          >
                            Bỏ Theo Dõi
                          </Button>
                        </div>
                      </Card.Body>
                    </Card>
                  </Col>
                ))}
              </Row>
            )}
          </Col>
        </Row>
      </Container>
    </>
  );
};

export default Favorites;

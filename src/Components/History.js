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

const History = () => {
  const { user } = useAuth();
  const [historyList, setHistoryList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Lấy lịch sử đọc từ Firestore
  useEffect(() => {
    if (!user) return;

    const fetchHistory = async () => {
      try {
        setLoading(true);
        const historyRef = collection(db, "users", user.uid, "readingHistory");
        const q = query(historyRef, orderBy("updatedAt", "desc"));
        const snapshot = await getDocs(q);

        const data = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }));

        setHistoryList(data);
      } catch (err) {
        console.error("Lỗi khi tải lịch sử:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, [user]);

  // Xóa một mục từ lịch sử
  const handleRemoveHistory = async (comicId) => {
    if (!window.confirm("Bạn có chắc muốn xóa truyện này khỏi lịch sử?"))
      return;

    try {
      await deleteDoc(
        doc(db, "users", user.uid, "readingHistory", comicId)
      );
      setHistoryList(historyList.filter((item) => item.id !== comicId));
    } catch (err) {
      console.error("Lỗi khi xóa:", err);
    }
  };

  // Xóa tất cả lịch sử
  const handleClearHistory = async () => {
    if (!window.confirm("Bạn có chắc muốn xóa toàn bộ lịch sử đọc?")) return;

    try {
      for (const item of historyList) {
        await deleteDoc(
          doc(db, "users", user.uid, "readingHistory", item.id)
        );
      }
      setHistoryList([]);
    } catch (err) {
      console.error("Lỗi khi xóa:", err);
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
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <>
      <Helmet>
        <title>Lịch Sử Đọc - TruyenHay.cc</title>
      </Helmet>
      <Container>
        <Menu />
        <Row className="mt-5">
          <Col>
            <div className="d-flex justify-content-between align-items-center mb-4">
              <h2 className="text-primary fw-bold mb-0">
                Lịch Sử Đọc Truyện
              </h2>
              {historyList.length > 0 && (
                <Button
                  variant="danger"
                  size="sm"
                  onClick={handleClearHistory}
                  className="fw-bold"
                >
                  🗑️ Xóa Tất Cả
                </Button>
              )}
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
                <p className="mt-3">Đang tải lịch sử đọc...</p>
              </div>
            ) : historyList.length === 0 ? (
              <Card className="text-center py-5">
                <Card.Body>
                  <h5 className="text-muted">Chưa có lịch sử đọc</h5>
                  <p className="text-muted">
                    Bắt đầu đọc những truyện bạn yêu thích để xem chúng ở đây
                  </p>
                  <Link to="/" className="btn btn-primary">
                    Khám Phá Truyện
                  </Link>
                </Card.Body>
              </Card>
            ) : (
              <Row className="g-3">
                {historyList.map((item) => (
                  <Col lg={3} md={4} sm={6} key={item.id}>
                    <Card
                      className="h-100 shadow-sm hover-shadow"
                      style={{ cursor: "pointer", transition: "all 0.3s" }}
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

                        <div className="mb-2">
                          <Badge bg="info">
                            {formatDate(item.updatedAt)}
                          </Badge>
                        </div>

                        {item.chapter && (
                          <small className="text-muted mb-3">
                            Chương: {item.chapter}
                          </small>
                        )}

                        <div className="mt-auto d-grid gap-2">
                          <Link
                            to={`/comics/${item.slug}`}
                            className="btn btn-sm btn-primary"
                          >
                            Tiếp Tục Đọc
                          </Link>
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => handleRemoveHistory(item.id)}
                          >
                            Xóa Khỏi Lịch Sử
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

export default History;

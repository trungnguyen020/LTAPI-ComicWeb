import axios from "axios";
import React, { useEffect, useState } from "react";
import {
  Badge,
  Button,
  Card,
  Col,
  Container,
  Pagination,
  Row,
} from "react-bootstrap";
import { Helmet } from "react-helmet";
import { Link, useParams } from "react-router-dom";
import Menu from "./include/Menu";

export const Genre = () => {
  const { slug } = useParams();
  const [getdata, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const items = getdata?.data?.data?.items;
  const [currentPage, setCurrentPage] = useState(1); // Trang hiện tại
  const itemsPerPage = 24; // Số lượng truyện hiển thị trên mỗi trang
  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await axios.get(
          `https://otruyenapi.com/v1/api/the-loai/${slug}?page=${currentPage}`,
        );
        setData(response);
        setLoading(false);
      } catch (error) {
        setError(error.message);
        setLoading(false);
      }
    };
    fetchData();
  }, [slug, currentPage]); // Thêm slug và currentPage vào dependency array để gọi lại API khi slug hoặc trang thay đổi

  if (loading) return <p className="text-center mt-5">Loading...</p>;
  if (error)
    return <p className="text-center mt-5 text-danger">Error: {error}</p>;
  const totalItems = getdata?.data?.data?.params?.pagination?.totalItems || 0;
  const totalPages = Math.ceil(totalItems / itemsPerPage); //totalPages = cell(totalItems / 24)
  const paginate = (pageNumber) => {
    setCurrentPage(pageNumber);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }; // Hàm chuyển trang
  return (
    <>
      <Row>
        <Menu></Menu>
      </Row>
      <Helmet>
        <title>{getdata?.data?.data?.seoOnPage?.titleHead}</title>
      </Helmet>
      <Container className="py-4">
        <Row className="mb-4">
          <Col>
            <Card className="shadow-sm">
              <Card.Body>
                <Card.Title className="fw-bold text-primary">
                  {getdata?.data?.data?.seoOnPage?.titleHead}
                </Card.Title>
                <Card.Text className="text-muted">
                  {getdata?.data?.data?.seoOnPage?.descriptionHead}
                </Card.Text>
              </Card.Body>
            </Card>
          </Col>
        </Row>
        <Row xs={1} md={2} lg={4} className="g-4">
          {/* xs, md, lg và g-4 giúp chia cột đều và tạo khoảng cách giữa các card */}
          {items && items.length > 0 ? (
            items.map((item, index) => (
              <Col key={index} className="d-flex">
                {/* d-flex ở Col giúp các Card trong cùng một hàng có chiều cao bằng nhau */}
                <Card className="shadow-sm w-100 d-flex flex-column">
                  <Card.Img
                    variant="top"
                    src={`https://img.otruyenapi.com/uploads/comics/${item.thumb_url}`}
                    style={{ height: "250px", objectFit: "cover" }}
                  />
                  <Card.Body className="d-flex flex-column">
                    {/* d-flex flex-column ở Body để điều khiển vị trí nội dung bên trong */}
                    <Card.Title
                      className="fs-6 fw-bold"
                      style={{
                        minHeight: "4rem",
                        display: "-webkit-box",
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: "vertical",
                        overflow: "hidden",
                      }}
                    >
                      {item.name || "No Title"}
                    </Card.Title>

                    <Card.Text className="small text-muted mb-2">
                      {new Date(item.updatedAt).toLocaleDateString("vi-VN")}
                    </Card.Text>

                    <Card.Text className="mb-3">
                      {item.category && item.category.length > 0 ? (
                        item.category.map((category, idx) => (
                          <Badge bg="info" key={idx} className="me-1 fw-normal">
                            {category.name}
                          </Badge>
                        ))
                      ) : (
                        <Badge bg="secondary">Others</Badge>
                      )}
                    </Card.Text>

                    {/* mt-auto sẽ đẩy nút bấm xuống sát đáy card bất kể tên truyện dài hay ngắn */}
                    <div className="mt-auto">
                      <Button
                        variant="primary w-100 btn-sm shadow-sm"
                        as={Link}
                        to={`/comics/${item.slug}`}
                      >
                        Đọc ngay
                      </Button>
                    </div>
                  </Card.Body>
                </Card>
              </Col>
            ))
          ) : (
            <Col xs={12}>
              <p className="text-center">No Content Available</p>
            </Col>
          )}
        </Row>
        <Pagination className="pagination-container">
          {/*Previous Button*/}
          <Pagination.Prev
            onClick={() => currentPage > 1 && paginate(currentPage - 1)}
            disabled={currentPage === 1}
          />
          {[...Array(totalPages)].map((_, index) => {
            const pageNumber = index + 1;

            const rangeStart = Math.floor((currentPage - 1) / 5) * 5 + 1;
            const rangeEnd = Math.min(rangeStart + 4, totalPages);

            if (pageNumber >= rangeStart && pageNumber <= rangeEnd) {
              return (
                <Pagination.Item
                  key={pageNumber}
                  active={pageNumber === currentPage}
                  onClick={() => paginate(pageNumber)}
                >
                  {pageNumber}
                </Pagination.Item>
              );
            }
            return null;
          })}
          {/*Next Button*/}
          <Pagination.Next
            onClick={() =>
              currentPage < totalPages && paginate(currentPage + 1)
            }
            disabled={currentPage === totalPages}
          />
        </Pagination>
      </Container>
    </>
  );
};

export default Genre;

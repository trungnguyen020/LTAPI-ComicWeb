import axios from "axios";
import React, { useEffect, useState } from "react";
import {
  Badge,
  Button,
  Card,
  Col,
  Container,
  ListGroup,
  Modal,
  Row,
  Spinner,
  Toast,
} from "react-bootstrap";
import { Helmet } from "react-helmet";
import { useParams } from "react-router-dom";
import Menu from "./include/Menu";
import CommentSection from "./CommentSection";
import { useAuth } from "../context/AuthContext";

const DetailPage = () => {
  const { slug } = useParams(); // Lấy slug từ URL
  const { user, isFollowing, followComic, unfollowComic, recordHistory } =
    useAuth();
  const [getdata, setData] = useState([]);
  const [getDataChapter, setDataChapter] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isFollowingComic, setIsFollowingComic] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");
  const [toastType, setToastType] = useState("success");
  const [currentChapterIndex, setCurrentChapterIndex] = useState(-1);
  const [allChapters, setAllChapters] = useState([]);
  const [currentChapterApiData, setCurrentChapterApiData] = useState(null);

  const item = getdata?.data?.data?.item;

  // Kiểm tra xem truyện có được theo dõi không
  useEffect(() => {
    if (!user || !item) return;

    const checkFollowing = async () => {
      const following = await isFollowing(user.uid, item._id);
      setIsFollowingComic(following);
    };

    checkFollowing();
  }, [user, item, isFollowing]);

  // Lấy dữ liệu truyện
  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await axios.get(
          `https://otruyenapi.com/v1/api/truyen-tranh/${slug}`
        );
        setData(response);
        
        // Flatten tất cả chapters thành một array
        const chapters = [];
        const itemData = response.data?.data?.data?.item;
        
        console.log("Item data:", itemData);
        console.log("Chapters:", itemData?.chapters);
        
        if (itemData?.chapters && Array.isArray(itemData.chapters)) {
          itemData.chapters.forEach((chapterGroup, groupIdx) => {
            console.log(`Chapter group ${groupIdx}:`, chapterGroup);
            if (chapterGroup.server_data && Array.isArray(chapterGroup.server_data)) {
              chapterGroup.server_data.forEach((chapter) => {
                chapters.push({
                  name: chapter.chapter_name,
                  api_data: chapter.chapter_api_data,
                });
              });
            }
          });
        }
        
        console.log("Final chapters array:", chapters);
        setAllChapters(chapters);
        setLoading(false);
      } catch (error) {
        console.error("Fetch error:", error);
        setError(error.message);
        setLoading(false);
      }
    };
    fetchData();
  }, [slug]);

  // Lưu vào lịch sử khi đọc chapter
  const handleReadChapter = async (chapter_api_data, chapterIndex = -1) => {
    try {
      const response = await axios.get(`${chapter_api_data}`);
      setDataChapter(response.data);
      setCurrentChapterApiData(chapter_api_data);

      // Tìm index từ chaptersToUse
      const chaptersToSearch = allChapters.length > 0 ? allChapters : getAllChaptersFromItem();
      let finalIndex = chaptersToSearch.findIndex((ch) => ch.api_data === chapter_api_data);
      if (finalIndex === -1) {
        finalIndex = chapterIndex; // fallback
      }
      setCurrentChapterIndex(finalIndex);
      // console.log("Set chapter index to:", finalIndex, "api_data:", chapter_api_data);

      // Lưu vào lịch sử nếu đã đăng nhập
      if (user && item) {
        await recordHistory(user.uid, {
          _id: item._id,
          title: item.name,
          slug: slug,
          cover: item.thumb_url,
          chapter: response.data.data.item.chapter_name,
        });
      }

      setLoading(false);
      setIsModalOpen(true);
    } catch (error) {
      console.error("Error reading chapter:", error);
      setError(error.message);
      setLoading(false);
    }
  };

  // Đi tới chương tiếp theo
  const handleNextChapter = async () => {
    const chaptersToUse = allChapters.length > 0 ? allChapters : getAllChaptersFromItem();
    
    // Tìm index dựa trên currentChapterApiData
    let currentIdx = currentChapterIndex;
    if (currentIdx === -1 && currentChapterApiData) {
      currentIdx = chaptersToUse.findIndex((ch) => ch.api_data === currentChapterApiData);
    }
    
    // console.log("Next - Current index:", currentIdx, "Total chapters:", chaptersToUse.length);
    
    if (currentIdx >= 0 && currentIdx < chaptersToUse.length - 1) {
      const nextIdx = currentIdx + 1;
      // console.log("Loading next chapter at index:", nextIdx);
      await handleReadChapter(chaptersToUse[nextIdx].api_data, nextIdx);
    }
  };

  // Đi tới chương trước đó
  const handlePrevChapter = async () => {
    const chaptersToUse = allChapters.length > 0 ? allChapters : getAllChaptersFromItem();
    
    // Tìm index dựa trên currentChapterApiData
    let currentIdx = currentChapterIndex;
    if (currentIdx === -1 && currentChapterApiData) {
      currentIdx = chaptersToUse.findIndex((ch) => ch.api_data === currentChapterApiData);
    }
    
    // console.log("Prev - Current index:", currentIdx, "Total chapters:", chaptersToUse.length);
    
    if (currentIdx > 0) {
      const prevIdx = currentIdx - 1;
      // console.log("Loading prev chapter at index:", prevIdx);
      await handleReadChapter(chaptersToUse[prevIdx].api_data, prevIdx);
    }
  };

  // Helper function để lấy chapters từ item (backup)
  const getAllChaptersFromItem = () => {
    const chapters = [];
    if (item?.chapters && Array.isArray(item.chapters)) {
      item.chapters.forEach((chapterGroup) => {
        if (chapterGroup.server_data && Array.isArray(chapterGroup.server_data)) {
          chapterGroup.server_data.forEach((chapter) => {
            chapters.push({
              name: chapter.chapter_name,
              api_data: chapter.chapter_api_data,
            });
          });
        }
      });
    }
    return chapters;
  };

  // Xử lý theo dõi/bỏ theo dõi
  const handleToggleFollow = async () => {
    if (!user) {
      setToastMessage("❌ Vui lòng đăng nhập để theo dõi truyện");
      setToastType("danger");
      setShowToast(true);
      return;
    }

    setFollowLoading(true);
    try {
      if (isFollowingComic) {
        // Bỏ theo dõi
        const success = await unfollowComic(user.uid, item._id);
        if (success) {
          setIsFollowingComic(false);
          setToastMessage("Đã bỏ theo dõi truyện này");
          setToastType("info");
        }
      } else {
        // Theo dõi
        const success = await followComic(user.uid, {
          _id: item._id,
          title: item.name,
          slug: slug,
          cover: item.thumb_url,
        });
        if (success) {
          setIsFollowingComic(true);
          setToastMessage("Đã thêm vào danh sách theo dõi");
          setToastType("success");
        }
      }
    } catch (err) {
      setToastMessage("Lỗi: " + err.message);
      setToastType("danger");
    } finally {
      setFollowLoading(false);
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
    }
  };

  const handleClose = () => setIsModalOpen(false);

  return (
    <>
      <Helmet>
        <title>{getdata?.data?.data?.seoOnPage?.titleHead}</title>
      </Helmet>
      {showToast && (
        <Toast
          show={showToast}
          onClose={() => setShowToast(false)}
          style={{
            position: "fixed",
            top: 20,
            right: 20,
            zIndex: 1000,
            minWidth: "300px",
          }}
        >
          <Toast.Body className={`bg-${toastType} text-white`}>
            {toastMessage}
          </Toast.Body>
        </Toast>
      )}
      <Container>
        <Menu></Menu>
        {loading ? (
          <div className="text-center py-5">
            <Spinner animation="border" role="status">
              <span className="visually-hidden">Loading...</span>
            </Spinner>
          </div>
        ) : error ? (
          <p className="text-center mt-5 text-danger">Error: {error}</p>
        ) : (
          <>
            <Row>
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
            <Row className="align-items-start">
              <Col lg={5} md={5}>
                {/* d-flex ở Col giúp các Card trong cùng một hàng có chiều cao bằng nhau */}
                <Card style={{ width: "36 rem" }}>
                  <Card.Img
                    variant="top"
                    src={`https://img.otruyenapi.com/uploads/comics/${item.thumb_url}`}
                    style={{ height: "450px", objectFit: "cover", width: "100%" }}
                  />
                  <Card.Body className="d-flex flex-column">
                    {/* d-flex flex-column ở Body để điều khiển vị trí nội dung bên trong */}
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
                      {item.name || "No Title"}
                    </Card.Title>
                    <Card.Title
                      dangerouslySetInnerHTML={{ __html: item.content }}
                    ></Card.Title>
                    <Card.Text className="small text-muted mb-2">
                      {new Date(item.updatedAt).toLocaleDateString("vi-VN")}
                    </Card.Text>
                    <Card.Text>{item.status}</Card.Text>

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
                    <Card.Text className="mb-3">
                      {item.author && item.author.length > 0 ? (
                        item.author.map((author, idx) => (
                          <Badge bg="info" key={idx} className="me-1 fw-normal">
                            {author.name}
                          </Badge>
                        ))
                      ) : (
                        <Badge bg="secondary">Đang cập nhật</Badge>
                      )}
                    </Card.Text>

                    {/* Follow Button */}
                    <div className="mt-3">
                      <Button
                        variant={isFollowingComic ? "danger" : "primary"}
                        className="w-100 fw-bold"
                        onClick={handleToggleFollow}
                        disabled={followLoading || !user}
                      >
                        {followLoading ? (
                          <>
                            <Spinner
                              as="span"
                              animation="border"
                              size="sm"
                              role="status"
                              aria-hidden="true"
                              className="me-2"
                            />
                            Đang xử lý...
                          </>
                        ) : isFollowingComic ? (
                          "Bỏ Theo Dõi"
                        ) : (
                          "Theo Dõi"
                        )}
                      </Button>
                      {!user && (
                        <small className="text-muted d-block mt-2 text-center">
                          Đăng nhập để theo dõi truyện
                        </small>
                      )}
                    </div>
                  </Card.Body>
                </Card>
              </Col>
              <Col lg={7} md={7}>
                <Card style={{ width: "46.5rem" }}>
                  <ListGroup className="scollable-list">
                    {item.chapters && item.chapters.length > 0 ? (
                      item.chapters.map((chapter, idx) => (
                        <div key={idx}>
                          <h5>{chapter.server_name}</h5>
                          <ListGroup.Item>
                            {chapter.server_data &&
                            chapter.server_data.length > 0 ? (
                              chapter.server_data.map((listchapter, subIdx) => (
                                <div
                                  className="chapter-click"
                                  key={subIdx}
                                  onClick={() => {
                                    const chapterIndex = allChapters.findIndex(
                                      (ch) => ch.api_data === listchapter.chapter_api_data
                                    );
                                    handleReadChapter(listchapter.chapter_api_data, chapterIndex);
                                  }}
                                >
                                  Chapter : {listchapter.chapter_name}
                                </div>
                              ))
                            ) : (
                              <span>Không có chương nào</span>
                            )}
                          </ListGroup.Item>
                        </div>
                      ))
                    ) : (
                      <span>Không có chương nào</span>
                    )}
                  </ListGroup>
                </Card>
                <Card>
                  <Card.Body>
                    <CommentSection slug={slug} />
                  </Card.Body>
                </Card>
              </Col>
            </Row>
          </>
        )}
        {isModalOpen && (
          <Modal show={isModalOpen} onHide={handleClose} size="lg" centered>
            <Modal.Header closeButton>
              <Modal.Title>
                {getDataChapter.data?.item?.chapter_name} -{" "}
                {getDataChapter.data?.item?.comic_name}
              </Modal.Title>
            </Modal.Header>
            <Modal.Body style={{ maxHeight: "70vh", overflowY: "auto" }}>
              {getDataChapter.data?.item?.chapter_image &&
              getDataChapter.data.item.chapter_image.length > 0
                ? getDataChapter.data.item.chapter_image.map(
                    (ChapterImage, index) => (
                      <Card.Img
                        key={index}
                        style={{ margin: "0 0 10px 0" }}
                        variant="top"
                        src={`${getDataChapter.data.domain_cdn}/${getDataChapter.data.item.chapter_path}/${ChapterImage.image_file}`}
                      />
                    )
                  )
                : "Không có hình ảnh nào..."}
            </Modal.Body>
            <Modal.Footer style={{ display: "flex", justifyContent: "space-between", gap: "10px" }}>
              <Button
                variant="outline-info"
                onClick={handlePrevChapter}
              >
                ⬅️ Chương Trước
              </Button>
              <Button variant="secondary" onClick={handleClose}>
                Đóng
              </Button>
              <Button
                variant="outline-info"
                onClick={handleNextChapter}
              >
                Chương Sau ➡️
              </Button>
            </Modal.Footer>
          </Modal>
        )}
      </Container>
    </>
  );
};

export default DetailPage;

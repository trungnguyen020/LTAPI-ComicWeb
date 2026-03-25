import { useState, useEffect } from "react";
import {
  collection,
  addDoc,
  getDocs,
  doc,
  deleteDoc,
  serverTimestamp,
  updateDoc,
  arrayUnion,
  arrayRemove,
} from "firebase/firestore";
import { db } from "../firebase";
import { useAuth } from "../context/AuthContext";
import { Alert, Button, Form, Spinner } from "react-bootstrap";

const formatTime = (ts) => {
  if (!ts?.seconds) return "";
  return new Date(ts.seconds * 1000).toLocaleString("vi-VN");
};

const Avatar = ({ name, size = 36, bg = "#ff6b6b" }) => (
  <div style={{
    width: size, height: size, borderRadius: "50%", background: bg,
    color: "#fff", display: "flex", alignItems: "center", justifyContent: "center",
    fontWeight: "700", fontSize: size * 0.38, flexShrink: 0,
  }}>
    {(name || "U").charAt(0).toUpperCase()}
  </div>
);

const CommentSection = ({ slug }) => {
  const { user, isAdmin } = useAuth();
  const [comments, setComments]         = useState([]);
  const [text, setText]                 = useState("");
  const [loading, setLoading]           = useState(false);
  const [fetching, setFetching]         = useState(true);
  const [error, setError]               = useState("");
  const [replyTo, setReplyTo]           = useState(null);
  const [replyText, setReplyText]       = useState("");
  const [replyLoading, setReplyLoading] = useState(false);
  const [likeLoading, setLikeLoading]   = useState("");

  // ✅ Không dùng colRef làm biến — gọi trực tiếp bằng slug
  const fetchComments = async () => {
    if (!slug) return;
    try {
      setFetching(true);
      const snap = await getDocs(collection(db, "comments", slug, "messages"));
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setComments(list);
    } catch (e) {
      console.error(e);
      setError("Không thể tải bình luận.");
    } finally {
      setFetching(false);
    }
  };

  // ✅ Chỉ chạy khi slug thay đổi
  useEffect(() => {
    fetchComments();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    if (!user) { setError("Bạn cần đăng nhập để bình luận!"); return; }
    try {
      setLoading(true);
      await addDoc(collection(db, "comments", slug, "messages"), {
        uid: user.uid,
        displayName: user.displayName || user.email,
        photoURL: user.photoURL || null,
        text: text.trim(),
        createdAt: serverTimestamp(),
        likes: [],
        replies: [],
      });
      setText("");
      fetchComments();
    } catch (e) {
      console.error(e);
      setError("Gửi bình luận thất bại!");
    } finally {
      setLoading(false);
    }
  };

  const handleReply = async (commentId) => {
    if (!replyText.trim()) return;
    if (!user) { setError("Bạn cần đăng nhập để trả lời!"); return; }
    try {
      setReplyLoading(true);
      const reply = {
        uid: user.uid,
        displayName: user.displayName || user.email,
        photoURL: user.photoURL || null,
        text: replyText.trim(),
        createdAt: new Date().toISOString(),
        id: Date.now().toString(),
      };
      await updateDoc(doc(db, "comments", slug, "messages", commentId), {
        replies: arrayUnion(reply),
      });
      setReplyTo(null);
      setReplyText("");
      fetchComments();
    } catch (e) {
      console.error(e);
      setError("Gửi trả lời thất bại!");
    } finally {
      setReplyLoading(false);
    }
  };

  const handleLike = async (commentId, likes) => {
    if (!user) { setError("Bạn cần đăng nhập để thích!"); return; }
    setLikeLoading(commentId);
    try {
      const liked = likes?.includes(user.uid);
      await updateDoc(doc(db, "comments", slug, "messages", commentId), {
        likes: liked ? arrayRemove(user.uid) : arrayUnion(user.uid),
      });
      fetchComments();
    } finally {
      setLikeLoading("");
    }
  };

  const handleDelete = async (commentId) => {
    if (!window.confirm("Xóa bình luận này?")) return;
    try {
      await deleteDoc(doc(db, "comments", slug, "messages", commentId));
      fetchComments();
    } catch { setError("Xóa thất bại!"); }
  };

  const handleDeleteReply = async (commentId, reply) => {
    if (!window.confirm("Xóa trả lời này?")) return;
    try {
      await updateDoc(doc(db, "comments", slug, "messages", commentId), {
        replies: arrayRemove(reply),
      });
      fetchComments();
    } catch { setError("Xóa thất bại!"); }
  };

  return (
    <div style={{ marginTop: "2rem", padding: "0 0 2rem" }}>
      <h5 style={{ fontWeight: "700", marginBottom: "1.2rem", fontSize: "18px" }}>
        💬 Bình luận ({comments.length})
      </h5>

      {error && (
        <Alert variant="danger" onClose={() => setError("")} dismissible style={{ fontSize: "14px" }}>
          {error}
        </Alert>
      )}

      {/* Form bình luận */}
      {user ? (
        <div style={{ display: "flex", gap: "12px", marginBottom: "1.5rem" }}>
          <Avatar name={user.displayName || user.email} />
          <div style={{ flex: 1 }}>
            <Form onSubmit={handleSubmit}>
              <Form.Control as="textarea" rows={2}
                placeholder="Viết bình luận của bạn..."
                value={text} onChange={(e) => setText(e.target.value)}
                style={{ borderRadius: "8px", resize: "none", fontSize: "14px", marginBottom: "8px" }}
              />
              <Button type="submit" disabled={loading || !text.trim()}
                style={{ background: "#ff6b6b", border: "none", borderRadius: "8px", fontSize: "14px", fontWeight: "600", padding: "6px 20px" }}>
                {loading ? <Spinner animation="border" size="sm" /> : "Gửi"}
              </Button>
            </Form>
          </div>
        </div>
      ) : (
        <div style={{ background: "#fff8f8", border: "1px solid #ffd6d6", borderRadius: "8px", padding: "12px 16px", marginBottom: "1.5rem", fontSize: "14px", color: "#888" }}>
          <a href="/login" style={{ color: "#ff6b6b", fontWeight: "600" }}>Đăng nhập</a> để bình luận
        </div>
      )}

      {/* Danh sách bình luận */}
      {fetching ? (
        <div style={{ textAlign: "center", padding: "2rem" }}>
          <Spinner animation="border" style={{ color: "#ff6b6b" }} />
        </div>
      ) : comments.length === 0 ? (
        <div style={{ textAlign: "center", padding: "2rem", color: "#aaa", fontSize: "14px" }}>
          Chưa có bình luận nào. Hãy là người đầu tiên!
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {comments.map((c) => (
            <div key={c.id} style={{ background: "#fff", borderRadius: "10px", padding: "14px 16px", boxShadow: "0 1px 6px rgba(0,0,0,0.06)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                {c.photoURL
                  ? <img src={c.photoURL} alt="" style={{ width: 36, height: 36, borderRadius: "50%", objectFit: "cover" }} />
                  : <Avatar name={c.displayName} bg={c.uid === user?.uid ? "#0d6efd" : "#ff6b6b"} />
                }
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: "700", fontSize: "14px" }}>{c.displayName}</div>
                  <div style={{ fontSize: "12px", color: "#aaa" }}>{formatTime(c.createdAt)}</div>
                </div>
                {(isAdmin || user?.uid === c.uid) && (
                  <Button size="sm" variant="outline-danger" onClick={() => handleDelete(c.id)}
                    style={{ fontSize: "12px", padding: "2px 10px" }}>Xóa</Button>
                )}
              </div>

              <p style={{ margin: "0 0 10px", fontSize: "14px", lineHeight: 1.6 }}>{c.text}</p>

              <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
                <button onClick={() => handleLike(c.id, c.likes)} disabled={likeLoading === c.id}
                  style={{ background: "none", border: "none", cursor: "pointer", padding: 0, fontSize: "13px",
                    color: c.likes?.includes(user?.uid) ? "#ff6b6b" : "#aaa",
                    fontWeight: c.likes?.includes(user?.uid) ? "700" : "400" }}>
                  ❤️ {c.likes?.length || 0}
                </button>
                {user && (
                  <button onClick={() => setReplyTo(replyTo?.id === c.id ? null : { id: c.id, displayName: c.displayName })}
                    style={{ background: "none", border: "none", cursor: "pointer", padding: 0, fontSize: "13px", color: "#0d6efd" }}>
                    💬 Trả lời
                  </button>
                )}
                {c.replies?.length > 0 && (
                  <span style={{ fontSize: "12px", color: "#ccc" }}>{c.replies.length} trả lời</span>
                )}
              </div>

              {/* Form reply */}
              {replyTo?.id === c.id && (
                <div style={{ display: "flex", gap: "10px", marginTop: "12px", paddingLeft: "8px", borderLeft: "3px solid #ff6b6b" }}>
                  <Avatar name={user?.displayName} size={30} bg="#0d6efd" />
                  <div style={{ flex: 1 }}>
                    <Form.Control as="textarea" rows={2} size="sm"
                      placeholder={`Trả lời ${replyTo.displayName}...`}
                      value={replyText} onChange={(e) => setReplyText(e.target.value)}
                      style={{ borderRadius: "8px", resize: "none", fontSize: "13px", marginBottom: "6px" }}
                    />
                    <div style={{ display: "flex", gap: "8px" }}>
                      <Button size="sm" disabled={replyLoading || !replyText.trim()} onClick={() => handleReply(c.id)}
                        style={{ background: "#ff6b6b", border: "none", fontSize: "13px", borderRadius: "6px" }}>
                        {replyLoading ? <Spinner animation="border" size="sm" /> : "Gửi"}
                      </Button>
                      <Button size="sm" variant="outline-secondary"
                        onClick={() => { setReplyTo(null); setReplyText(""); }}
                        style={{ fontSize: "13px", borderRadius: "6px" }}>Hủy</Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Replies */}
              {c.replies?.length > 0 && (
                <div style={{ marginTop: "12px", paddingLeft: "16px", borderLeft: "2px solid #f0f0f0", display: "flex", flexDirection: "column", gap: "10px" }}>
                  {c.replies.map((r) => (
                    <div key={r.id} style={{ display: "flex", gap: "8px" }}>
                      {r.photoURL
                        ? <img src={r.photoURL} alt="" style={{ width: 28, height: 28, borderRadius: "50%", objectFit: "cover" }} />
                        : <Avatar name={r.displayName} size={28} bg="#888" />
                      }
                      <div style={{ flex: 1, background: "#f8f9fa", borderRadius: "8px", padding: "8px 12px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span style={{ fontWeight: "700", fontSize: "13px" }}>{r.displayName}</span>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <span style={{ fontSize: "11px", color: "#aaa" }}>
                              {r.createdAt ? new Date(r.createdAt).toLocaleString("vi-VN") : ""}
                            </span>
                            {(isAdmin || user?.uid === r.uid) && (
                              <button onClick={() => handleDeleteReply(c.id, r)}
                                style={{ background: "none", border: "none", cursor: "pointer", color: "#dc3545", fontSize: "12px", padding: 0 }}>
                                Xóa
                              </button>
                            )}
                          </div>
                        </div>
                        <p style={{ margin: "4px 0 0", fontSize: "13px", lineHeight: 1.5 }}>{r.text}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CommentSection;
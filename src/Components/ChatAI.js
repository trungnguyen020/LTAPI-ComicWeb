import React, { useState, useRef, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import "../css/ChatAI.css";

const GEMINI_API_KEY = process.env.REACT_APP_GEMINI_API_KEY;
const SYSTEM_PROMPT = `Bạn là trợ lý AI chuyên tư vấn truyện tranh cho website TruyenHay.cc. 
Hãy giúp người dùng:
- Gợi ý truyện theo sở thích (thể loại, nội dung)
- Tóm tắt nội dung truyện
- Tìm truyện tương tự
- Giải đáp thắc mắc về truyện
Trả lời ngắn gọn, thân thiện bằng tiếng Việt.`;

const ChatAI = () => {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: `Xin chào${user?.displayName ? " " + user.displayName : ""}! 👋\nTôi là trợ lý AI của TruyenHay.cc.\nBạn muốn tôi gợi ý truyện gì hôm nay?`,
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [hasNew, setHasNew] = useState(false);
  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
      setTimeout(() => inputRef.current?.focus(), 100);
      setHasNew(false);
    }
  }, [open, messages]);

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || loading) return;

    const userMsg = { role: "user", text };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      // Build history cho Gemini
      const history = messages.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.text }],
      }));

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: SYSTEM_PROMPT }] },
            contents: [...history, { role: "user", parts: [{ text }] }],
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 1024,
            },
          }),
        }
      );

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err?.error?.message || "API error");
      }

      const data = await response.json();
      const reply =
        data?.candidates?.[0]?.content?.parts?.[0]?.text ||
        "Xin lỗi, tôi không thể trả lời lúc này. Vui lòng thử lại!";

      setMessages((prev) => [...prev, { role: "assistant", text: reply }]);
      if (!open) setHasNew(true);
    } catch (err) {
      console.error("Gemini API error:", err);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: `❌ Lỗi: ${err.message || "Không thể kết nối. Vui lòng thử lại!"}` },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const clearChat = () => {
    setMessages([
      {
        role: "assistant",
        text: `Xin chào${user?.displayName ? " " + user.displayName : ""}! 👋\nTôi là trợ lý AI của TruyenHay.cc.\nBạn muốn tôi gợi ý truyện gì hôm nay?`,
      },
    ]);
  };

  // Gợi ý nhanh
  const suggestions = [
    "Gợi ý truyện kiếm hiệp hay",
    "Truyện giống Solo Leveling",
    "Truyện ngôn tình hay nhất",
  ];

  return (
    <>
      {/* Floating Button */}
      <button
        className={`chat-ai-fab ${open ? "chat-ai-fab-open" : ""}`}
        onClick={() => setOpen(!open)}
        aria-label="Chat AI"
      >
        {open ? (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        ) : (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            <circle cx="12" cy="10" r="1" fill="currentColor"/>
            <circle cx="8" cy="10" r="1" fill="currentColor"/>
            <circle cx="16" cy="10" r="1" fill="currentColor"/>
          </svg>
        )}
        {hasNew && !open && <span className="chat-ai-dot" />}
      </button>

      {/* Chat Window */}
      {open && (
        <div className="chat-ai-window">
          {/* Header */}
          <div className="chat-ai-header">
            <div className="chat-ai-header-info">
              <div className="chat-ai-avatar">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>
                </svg>
              </div>
              <div>
                <div className="chat-ai-title">Trợ lý AI</div>
                <div className="chat-ai-status">
                  <span className="chat-ai-online" />
                  Gemini AI · TruyenHay.cc
                </div>
              </div>
            </div>
            <button className="chat-ai-clear" onClick={clearChat} title="Xoá lịch sử">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/>
              </svg>
            </button>
          </div>

          {/* Messages */}
          <div className="chat-ai-messages">
            {messages.map((msg, i) => (
              <div key={i} className={`chat-ai-msg ${msg.role === "user" ? "chat-ai-msg-user" : "chat-ai-msg-ai"}`}>
                {msg.role === "assistant" && (
                  <div className="chat-ai-msg-avatar">AI</div>
                )}
                <div className="chat-ai-bubble">
                  {msg.text.split("\n").map((line, j) => (
                    <span key={j}>{line}{j < msg.text.split("\n").length - 1 && <br />}</span>
                  ))}
                </div>
              </div>
            ))}

            {loading && (
              <div className="chat-ai-msg chat-ai-msg-ai">
                <div className="chat-ai-msg-avatar">AI</div>
                <div className="chat-ai-bubble chat-ai-typing">
                  <span /><span /><span />
                </div>
              </div>
            )}

            {/* Gợi ý nhanh — chỉ hiện khi chỉ có 1 tin nhắn đầu */}
            {messages.length === 1 && !loading && (
              <div className="chat-ai-suggestions">
                {suggestions.map((s, i) => (
                  <button key={i} className="chat-ai-suggestion" onClick={() => { setInput(s); inputRef.current?.focus(); }}>
                    {s}
                  </button>
                ))}
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div className="chat-ai-input-wrap">
            <textarea
              ref={inputRef}
              className="chat-ai-input"
              placeholder="Hỏi về truyện..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={1}
              disabled={loading}
            />
            <button
              className="chat-ai-send"
              onClick={sendMessage}
              disabled={!input.trim() || loading}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
              </svg>
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default ChatAI;
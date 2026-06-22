import express from "express";
const app = express();
app.get("/api/chat", (req, res) => {
  const e = new Error("test");
  res.status(500).json({ error: "Failed to chat with AI", details: String(e), rawError: e });
});
app.listen(3002);
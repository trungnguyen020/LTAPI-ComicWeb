import express from 'express';
import cors from 'cors';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import db from './src/db.js';
import swaggerUi from 'swagger-ui-express';
import fs from 'fs';
import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import morgan from 'morgan';
import winston from 'winston';
import { generateAiKnowledgeBase } from './src/ai-kb.ts';

const firebaseConfig = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'firebase-applet-config.json'), 'utf8'));
if (getApps().length === 0) {
  initializeApp({ projectId: firebaseConfig.projectId });
}

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console()
  ]
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());
  app.use(morgan('combined', { stream: { write: (message) => logger.info(message.trim()) } }));

  const swaggerDocument = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'swagger.json'), 'utf8'));
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

  // Generate knowledge base on startup
  generateAiKnowledgeBase(db);

  app.get('/api/test-route', (req, res) => res.json({ result: "my-test" }));
  app.post('/api/chat', async (req, res) => {
    return res.json({ zonk: 1 });
    try {
      const { message, history } = req.body;
      const { GoogleGenAI } = await import('@google/genai');
      const ai = new GoogleGenAI({ 
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
      });
      
      let kbData = '[]';
      try {
        kbData = fs.readFileSync(path.join(process.cwd(), 'mangas_for_ai.json'), 'utf8');
      } catch (e) {
        // Fallback or missing file
      }

      const systemInstruction = `You are a helpful and intelligent Manga Assistant for "MangaElite".
Your job is to answer user questions, recommend mangas, and give short summaries based on the provided Knowledge Base.
Always be polite, enthusiastic, and concise. Format your answers clearly using Markdown (bolding titles, using bullet points for lists, etc).

Here is the current Manga Knowledge Base (in JSON):
${kbData}

When user asks for recommendations, select and describe mangas from this list that match their criteria.
If a user asks about a general manga not in the list, you can still answer but mention it's not currently available in our library!
`;

      const mappedHistory = (history || []).map((msg: any) => ({
        role: msg.role === 'ai' ? 'model' : 'user',
        parts: [{ text: msg.content }]
      }));

      const chat = ai.chats.create({
        model: "gemini-2.5-flash",
        config: { systemInstruction },
        history: mappedHistory
      });

      const response = await chat.sendMessage(message);
      
      res.json({ reply: response.text });
    } catch (e: any) {
      console.error('API /api/chat EXCEPTION:', e?.message || e);
      logger.error('API /api/chat Exception', { error: e?.message || String(e) });
      res.status(500).json({ error: 'Failed to chat with AI', details: e?.message || String(e) });
    }
  });

  app.use(async (req, res, next) => {
    const authHeader = req.headers.authorization;
    let uid = req.headers['x-user-uid'];

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split('Bearer ')[1];
      try {
        const decodedToken = await getAuth().verifyIdToken(token);
        uid = decodedToken.uid;
      } catch (error: any) {
        logger.warn('JWT Verification Error', { error: error.message });
      }
    }
    
    (req as any).uid = uid;
    next();
  });


  // API: Sync user info on login
  app.post('/api/users/sync', (req, res) => {
    try {
      const uid = (req as any).uid;
      const { email } = req.body;
      const existing = db.prepare('SELECT id FROM users WHERE id = ?').get(uid);
      if (!existing) {
        db.prepare('INSERT INTO users (id, email, role, status) VALUES (?, ?, ?, ?)').run(uid, email, 'user', 'ACTIVE');
      }
      res.json({ success: true });
    } catch (e: any) {
      logger.error('API Exception', { route: req?.path, error: e.message || e, stack: e.stack });
      res.status(500).json({ error: e.message });
    }
  });

  // API: Get user role
  app.get('/api/users/:id/role', (req, res) => {
    try {
      const user = db.prepare('SELECT role FROM users WHERE id = ?').get(req.params.id) as any;
      res.json({ role: user?.role || 'user' });
    } catch (e) {
      logger.error('API Exception', { route: req?.path, error: e.message || e, stack: e.stack });
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // API: Get admin dashboard stats
  app.get('/api/admin/stats', (req, res) => {
    try {
      const uid = (req as any).uid;
      const user = db.prepare('SELECT role FROM users WHERE id = ?').get(uid) as any;
      if (!user || (user.role !== 'admin' && user.role !== 'uploader')) {
        return res.status(403).json({ error: 'Forbidden' });
      }

      let totalMangas, totalChapters, totalViews, adminStats = {};
      if (user.role === 'admin') {
        totalMangas = db.prepare('SELECT COUNT(*) as count FROM mangas').get() as any;
        totalChapters = db.prepare('SELECT COUNT(*) as count FROM chapters').get() as any;
        totalViews = db.prepare('SELECT SUM(views) as count FROM mangas').get() as any;
        const totalUsers = db.prepare('SELECT COUNT(*) as count FROM users').get() as any;
        adminStats = { totalUsers: totalUsers.count };
      } else {
        totalMangas = db.prepare('SELECT COUNT(*) as count FROM mangas WHERE uploader_id = ?').get(uid) as any;
        totalChapters = db.prepare(`SELECT COUNT(chapters.id) as count FROM chapters JOIN mangas ON chapters.manga_id = mangas.id WHERE mangas.uploader_id = ?`).get(uid) as any;
        totalViews = db.prepare('SELECT SUM(views) as count FROM mangas WHERE uploader_id = ?').get(uid) as any;
      }

      res.json({
        totalMangas: totalMangas.count || 0,
        totalChapters: totalChapters.count || 0,
        totalViews: totalViews.count || 0,
        ...adminStats
      });
    } catch (e) {
      logger.error('API Exception', { route: req?.path, error: e.message || e, stack: e.stack });
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // API: Admin/Uploader create manga
  app.post('/api/admin/mangas', (req, res) => {
    try {
      const uid = (req as any).uid;
      const user = db.prepare('SELECT role FROM users WHERE id = ?').get(uid) as any;
      if (!user || (user.role !== 'admin' && user.role !== 'uploader')) {
        return res.status(403).json({ error: 'Forbidden' });
      }

      const { id, title, description, thumbnail, status, author } = req.body;
      const mangaId = id || title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      
      const uploaderId = user.role === 'admin' ? (req.body.uploader_id || uid) : uid;

      db.prepare('INSERT INTO mangas (id, title, thumbnail, description, status, author, uploader_id, views, rating) VALUES (?, ?, ?, ?, ?, ?, ?, 0, 0)').run(
        mangaId, title, thumbnail || '', description || '', status || 'Ongoing', author || '', uploaderId
      );

      res.json({ success: true, id: mangaId });
    } catch (e: any) {
      logger.error('API Exception', { route: req?.path, error: e.message || e, stack: e.stack });
      res.status(500).json({ error: e.message || 'Internal error' });
    }
  });

  // API: Admin/Uploader update manga
  app.put('/api/admin/mangas/:id', (req, res) => {
    try {
      const uid = (req as any).uid;
      const id = req.params.id;
      const user = db.prepare('SELECT role FROM users WHERE id = ?').get(uid) as any;
      if (!user || (user.role !== 'admin' && user.role !== 'uploader')) {
        return res.status(403).json({ error: 'Forbidden' });
      }

      if (user.role === 'uploader') {
        const manga = db.prepare('SELECT uploader_id FROM mangas WHERE id = ?').get(id) as any;
        if (!manga || manga.uploader_id !== uid) return res.status(403).json({ error: 'Forbidden' });
      }

      const { title, description, thumbnail, status, author } = req.body;
      db.prepare('UPDATE mangas SET title = ?, description = ?, thumbnail = ?, status = ?, author = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(
        title, description, thumbnail, status, author, id
      );

      res.json({ success: true });
    } catch (e: any) {
      logger.error('API Exception', { route: req?.path, error: e.message || e, stack: e.stack });
      res.status(500).json({ error: e.message || 'Internal error' });
    }
  });

  // API: Admin/Uploader delete manga
  app.delete('/api/admin/mangas/:id', (req, res) => {
    try {
      const uid = (req as any).uid;
      const id = req.params.id;
      const user = db.prepare('SELECT role FROM users WHERE id = ?').get(uid) as any;
      if (!user || (user.role !== 'admin' && user.role !== 'uploader')) {
        return res.status(403).json({ error: 'Forbidden' });
      }

      if (user.role === 'uploader') {
        const manga = db.prepare('SELECT uploader_id FROM mangas WHERE id = ?').get(id) as any;
        if (!manga || manga.uploader_id !== uid) return res.status(403).json({ error: 'Forbidden' });
      }

      db.prepare('DELETE FROM mangas WHERE id = ?').run(id);
      res.json({ success: true });
    } catch (e) {
      logger.error('API Exception', { route: req?.path, error: e.message || e, stack: e.stack });
      res.status(500).json({ error: 'Internal error' });
    }
  });

  // API: Admin/Uploader create chapter
  app.post('/api/admin/chapters', (req, res) => {
    try {
      const uid = (req as any).uid;
      const user = db.prepare('SELECT role FROM users WHERE id = ?').get(uid) as any;
      if (!user || (user.role !== 'admin' && user.role !== 'uploader')) {
        return res.status(403).json({ error: 'Forbidden' });
      }

      const { manga_id, title, chapter_number, url } = req.body;
      if (user.role === 'uploader') {
        const manga = db.prepare('SELECT uploader_id FROM mangas WHERE id = ?').get(manga_id) as any;
        if (!manga || manga.uploader_id !== uid) return res.status(403).json({ error: 'Forbidden' });
      }

      const id = `${manga_id}-chapter-${chapter_number}`;
      db.prepare('INSERT INTO chapters (id, manga_id, title, chapter_number, url) VALUES (?, ?, ?, ?, ?)').run(
        id, manga_id, title, chapter_number, url || ''
      );

      // Update manga updated_at
      db.prepare('UPDATE mangas SET updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(manga_id);

      res.json({ success: true, id });
    } catch (e: any) {
      logger.error('API Exception', { route: req?.path, error: e.message || e, stack: e.stack });
      res.status(500).json({ error: e.message || 'Internal error' });
    }
  });

  // API: Admin/Uploader delete chapter
  app.delete('/api/admin/chapters/:id', (req, res) => {
    try {
      const uid = (req as any).uid;
      const id = req.params.id;
      const user = db.prepare('SELECT role FROM users WHERE id = ?').get(uid) as any;
      if (!user || (user.role !== 'admin' && user.role !== 'uploader')) {
        return res.status(403).json({ error: 'Forbidden' });
      }

      if (user.role === 'uploader') {
        const chapter = db.prepare('SELECT manga_id FROM chapters WHERE id = ?').get(id) as any;
        if (!chapter) return res.status(404).json({ error: 'Not found' });
        const manga = db.prepare('SELECT uploader_id FROM mangas WHERE id = ?').get(chapter.manga_id) as any;
        if (!manga || manga.uploader_id !== uid) return res.status(403).json({ error: 'Forbidden' });
      }

      db.prepare('DELETE FROM chapters WHERE id = ?').run(id);
      res.json({ success: true });
    } catch (e) {
      logger.error('API Exception', { route: req?.path, error: e.message || e, stack: e.stack });
      res.status(500).json({ error: 'Internal error' });
    }
  });

  // API: Admin/Uploader add pages to chapter
  app.post('/api/admin/chapters/:id/pages', (req, res) => {
    try {
      const uid = (req as any).uid;
      const id = req.params.id;
      const user = db.prepare('SELECT role FROM users WHERE id = ?').get(uid) as any;
      if (!user || (user.role !== 'admin' && user.role !== 'uploader')) {
        return res.status(403).json({ error: 'Forbidden' });
      }

      if (user.role === 'uploader') {
        const chapter = db.prepare('SELECT manga_id FROM chapters WHERE id = ?').get(id) as any;
        if (!chapter) return res.status(404).json({ error: 'Not found' });
        const manga = db.prepare('SELECT uploader_id FROM mangas WHERE id = ?').get(chapter.manga_id) as any;
        if (!manga || manga.uploader_id !== uid) return res.status(403).json({ error: 'Forbidden' });
      }

      const { urls } = req.body; // array of urls
      if (!Array.isArray(urls)) return res.status(400).json({ error: 'urls must be an array' });

      const currentPages = db.prepare('SELECT COUNT(*) as count FROM chapter_images WHERE chapter_id = ?').get(id) as any;
      let startNumber = (currentPages.count || 0) + 1;

      const insert = db.prepare('INSERT INTO chapter_images (chapter_id, image_url, page_number) VALUES (?, ?, ?)');
      db.transaction(() => {
        for (const url of urls) {
          insert.run(id, url, startNumber);
          startNumber++;
        }
      })();

      res.json({ success: true });
    } catch (e: any) {
      logger.error('API Exception', { route: req?.path, error: e.message || e, stack: e.stack });
      res.status(500).json({ error: e.message || 'Internal error' });
    }
  });

  // API: Admin/Uploader delete page
  app.delete('/api/admin/chapters/:chapterId/pages/:pageId', (req, res) => {
    try {
      const uid = (req as any).uid;
      const { chapterId, pageId } = req.params;
      const user = db.prepare('SELECT role FROM users WHERE id = ?').get(uid) as any;
      if (!user || (user.role !== 'admin' && user.role !== 'uploader')) {
        return res.status(403).json({ error: 'Forbidden' });
      }

      if (user.role === 'uploader') {
        const chapter = db.prepare('SELECT manga_id FROM chapters WHERE id = ?').get(chapterId) as any;
        if (!chapter) return res.status(404).json({ error: 'Not found' });
        const manga = db.prepare('SELECT uploader_id FROM mangas WHERE id = ?').get(chapter.manga_id) as any;
        if (!manga || manga.uploader_id !== uid) return res.status(403).json({ error: 'Forbidden' });
      }

      db.prepare('DELETE FROM chapter_images WHERE id = ? AND chapter_id = ?').run(pageId, chapterId);
      
      // Re-order pages
      const remainingPages = db.prepare('SELECT id FROM chapter_images WHERE chapter_id = ? ORDER BY page_number ASC').all(chapterId) as any[];
      const update = db.prepare('UPDATE chapter_images SET page_number = ? WHERE id = ?');
      db.transaction(() => {
        remainingPages.forEach((p, idx) => update.run(idx + 1, p.id));
      })();

      res.json({ success: true });
    } catch (e) {
      logger.error('API Exception', { route: req?.path, error: e.message || e, stack: e.stack });
      res.status(500).json({ error: 'Internal error' });
    }
  });

  // API: Admin/Uploader reorder pages
  app.put('/api/admin/chapters/:chapterId/pages/reorder', (req, res) => {
    try {
      const uid = (req as any).uid;
      const { chapterId } = req.params;
      const { pageIds } = req.body;

      const user = db.prepare('SELECT role FROM users WHERE id = ?').get(uid) as any;
      if (!user || (user.role !== 'admin' && user.role !== 'uploader')) {
        return res.status(403).json({ error: 'Forbidden' });
      }

      if (user.role === 'uploader') {
        const chapter = db.prepare('SELECT manga_id FROM chapters WHERE id = ?').get(chapterId) as any;
        if (!chapter) return res.status(404).json({ error: 'Not found' });
        const manga = db.prepare('SELECT uploader_id FROM mangas WHERE id = ?').get(chapter.manga_id) as any;
        if (!manga || manga.uploader_id !== uid) return res.status(403).json({ error: 'Forbidden' });
      }

      if (!Array.isArray(pageIds)) return res.status(400).json({ error: 'pageIds must be an array' });

      const update = db.prepare('UPDATE chapter_images SET page_number = ? WHERE id = ? AND chapter_id = ?');
      db.transaction(() => {
        pageIds.forEach((id, idx) => update.run(idx + 1, id, chapterId));
      })();

      res.json({ success: true });
    } catch (e: any) {
      logger.error('API Exception', { route: req?.path, error: e.message || e, stack: e.stack });
      res.status(500).json({ error: e.message || 'Internal error' });
    }
  });

  // API: Admin/Uploader get mangas
  app.get('/api/admin/mangas', (req, res) => {
    try {
      const uid = (req as any).uid;
      const user = db.prepare('SELECT role FROM users WHERE id = ?').get(uid) as any;
      if (!user || (user.role !== 'admin' && user.role !== 'uploader')) {
        return res.status(403).json({ error: 'Forbidden' });
      }

      let query = 'SELECT m.*, (SELECT COUNT(*) FROM chapters c WHERE c.manga_id = m.id) as chapter_count FROM mangas m';
      let args: any[] = [];
      if (user.role === 'uploader') {
        query += ' WHERE m.uploader_id = ?';
        args = [uid];
      }
      query += ' ORDER BY updated_at DESC';

      const mangas = db.prepare(query).all(...args) as any[];
      const formatted = mangas.map((m: any) => {
        const tags = db.prepare('SELECT tags.name FROM tags JOIN manga_tags ON tags.id = manga_tags.tag_id WHERE manga_tags.manga_id = ?').all(m.id).map((t: any) => t.name);
        return { ...m, tags };
      });

      res.json({ mangas: formatted });
    } catch (e) {
      logger.error('API Exception', { route: req?.path, error: e.message || e, stack: e.stack });
      res.status(500).json({ error: 'Internal error' });
    }
  });

  // API: Get all tags (genres)
  app.get('/api/tags', async (req, res) => {
    try {
      const tags = db.prepare('SELECT * FROM tags').all();
      res.json(tags);
    } catch (error) {
      logger.error('API Exception', { route: req?.path, error: error.message || error, stack: error.stack });
      console.error(error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // API: Admin Tags Management
  app.post('/api/admin/tags', (req, res) => {
    try {
      const uid = (req as any).uid;
      const user = db.prepare('SELECT role FROM users WHERE id = ?').get(uid) as any;
      if (!user || user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
      
      const { id, name } = req.body;
      db.prepare('INSERT INTO tags (id, name) VALUES (?, ?)').run(id, name);
      res.json({ success: true, id, name });
    } catch (e: any) {
      logger.error('API Exception', { route: req?.path, error: e.message || e, stack: e.stack });
      res.status(500).json({ error: e.message || 'Internal error' });
    }
  });

  app.delete('/api/admin/tags/:id', (req, res) => {
    try {
      const uid = (req as any).uid;
      const user = db.prepare('SELECT role FROM users WHERE id = ?').get(uid) as any;
      if (!user || user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
      
      db.prepare('DELETE FROM tags WHERE id = ?').run(req.params.id);
      res.json({ success: true });
    } catch (e: any) {
      logger.error('API Exception', { route: req?.path, error: e.message || e, stack: e.stack });
      res.status(500).json({ error: e.message || 'Internal error' });
    }
  });

  app.put('/api/admin/tags/:id', (req, res) => {
    try {
      const uid = (req as any).uid;
      const user = db.prepare('SELECT role FROM users WHERE id = ?').get(uid) as any;
      if (!user || user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
      
      const { name } = req.body;
      if (!name) return res.status(400).json({ error: 'Name is required' });
      
      const stmt = db.prepare('UPDATE tags SET name = ? WHERE id = ?');
      const info = stmt.run(name, req.params.id);
      if (info.changes === 0) return res.status(404).json({ error: 'Tag not found' });
      res.json({ success: true });
    } catch (e: any) {
      logger.error('API Exception', { route: req?.path, error: e.message || e, stack: e.stack });
      res.status(500).json({ error: e.message || 'Internal error' });
    }
  });

  app.put('/api/admin/authors', (req, res) => {
    try {
      const uid = (req as any).uid;
      const user = db.prepare('SELECT role FROM users WHERE id = ?').get(uid) as any;
      if (!user || user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
      
      const { oldName, newName } = req.body;
      if (!oldName || !newName) return res.status(400).json({ error: 'Missing name' });
      
      db.prepare('UPDATE mangas SET author = ? WHERE author = ?').run(newName, oldName);
      
      res.json({ success: true });
    } catch (e: any) {
      logger.error('API Exception', { route: req?.path, error: e.message || e, stack: e.stack });
      res.status(500).json({ error: e.message || 'Internal error' });
    }
  });

  // API: Admin Delete Author Action / Get Authors
  app.get('/api/admin/authors', (req, res) => {
    try {
      // List authors directly from the mangas table
      const authors = db.prepare(`
        SELECT author, COUNT(id) as works 
        FROM mangas 
        WHERE author IS NOT NULL AND author != '' 
        GROUP BY author 
        ORDER BY works DESC
      `).all();
      res.json(authors);
    } catch (e: any) {
      logger.error('API Exception', { route: req?.path, error: e.message || e, stack: e.stack });
      res.status(500).json({ error: e.message });
    }
  });

  // API: Admin Users Management
  app.get('/api/admin/users', (req, res) => {
    try {
      const uid = (req as any).uid;
      const user = db.prepare('SELECT role FROM users WHERE id = ?').get(uid) as any;
      if (!user || user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
      
      const users = db.prepare('SELECT * FROM users ORDER BY created_at DESC').all();
      res.json(users);
    } catch (e: any) {
      logger.error('API Exception', { route: req?.path, error: e.message || e, stack: e.stack });
      res.status(500).json({ error: e.message });
    }
  });

  app.put('/api/admin/users/:id/role', (req, res) => {
    try {
      const uid = (req as any).uid;
      const user = db.prepare('SELECT role FROM users WHERE id = ?').get(uid) as any;
      if (!user || user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
      
      const { role } = req.body;
      db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, req.params.id);
      res.json({ success: true });
    } catch (e: any) {
      logger.error('API Exception', { route: req?.path, error: e.message || e, stack: e.stack });
      res.status(500).json({ error: e.message });
    }
  });

  app.put('/api/admin/users/:id/status', (req, res) => {
    try {
      const uid = (req as any).uid;
      const user = db.prepare('SELECT role FROM users WHERE id = ?').get(uid) as any;
      if (!user || user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
      
      const { status } = req.body;
      db.prepare('UPDATE users SET status = ? WHERE id = ?').run(status, req.params.id);
      res.json({ success: true });
    } catch (e: any) {
      logger.error('API Exception', { route: req?.path, error: e.message || e, stack: e.stack });
      res.status(500).json({ error: e.message });
    }
  });

  app.delete('/api/admin/users/:id', (req, res) => {
    try {
      const uid = (req as any).uid;
      const user = db.prepare('SELECT role FROM users WHERE id = ?').get(uid) as any;
      if (!user || user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
      
      db.prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
      res.json({ success: true });
    } catch (e: any) {
      logger.error('API Exception', { route: req?.path, error: e.message || e, stack: e.stack });
      res.status(500).json({ error: e.message });
    }
  });

  app.post('/api/admin/users', (req, res) => {
    try {
      const uid = (req as any).uid;
      const user = db.prepare('SELECT role FROM users WHERE id = ?').get(uid) as any;
      if (!user || user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
      
      const { email, role, status } = req.body;
      const id = "manual_" + Date.now().toString(); // manual user
      db.prepare('INSERT INTO users (id, email, role, status) VALUES (?, ?, ?, ?)').run(id, email, role || 'user', status || 'ACTIVE');
      res.json({ success: true });
    } catch (e: any) {
      logger.error('API Exception', { route: req?.path, error: e.message || e, stack: e.stack });
      res.status(500).json({ error: e.message });
    }
  });

  app.post('/api/admin/notifications', (req, res) => {
    try {
      const uid = (req as any).uid;
      const user = db.prepare('SELECT role FROM users WHERE id = ?').get(uid) as any;
      if (!user || user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });
      
      const { user_id, title, message } = req.body;
      db.prepare('INSERT INTO notifications (user_id, title, message) VALUES (?, ?, ?)').run(user_id || 'ALL', title, message);
      res.json({ success: true });
    } catch (e: any) {
      logger.error('API Exception', { route: req?.path, error: e.message || e, stack: e.stack });
      res.status(500).json({ error: e.message });
    }
  });

  // API: Get mangas (Home/Lists)
  app.get('/api/mangas', async (req, res) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const status = req.query.status as string;
      const limit = 20;
      const offset = (page - 1) * limit;

      let query = 'SELECT * FROM mangas ORDER BY views DESC LIMIT ? OFFSET ?';
      let args: any[] = [limit, offset];

      if (status === 'hoan-thanh') {
        query = 'SELECT * FROM mangas WHERE status = ? ORDER BY views DESC LIMIT ? OFFSET ?';
        args = ['Completed', limit, offset];
      } else if (status === 'dang-phat-hanh') {
        query = 'SELECT * FROM mangas WHERE status = ? ORDER BY views DESC LIMIT ? OFFSET ?';
        args = ['Ongoing', limit, offset];
      }

      const mangas = db.prepare(query).all(...args) as any[];
      
      const formatted = mangas.map((m: any) => {
        const tags = db.prepare('SELECT tags.name FROM tags JOIN manga_tags ON tags.id = manga_tags.tag_id WHERE manga_tags.manga_id = ?').all(m.id).map((t: any) => t.name);
        return {
          id: m.id,
          title: m.title,
          thumbnail: m.thumbnail,
          description: m.description,
          status: m.status,
          views: m.views,
          rating: m.rating,
          author: m.author,
          tags: tags
        };
      });

      res.json({ 
        mangas: formatted, 
        pagination: { totalItems: 30, totalItemsPerPage: limit, currentPage: page, pageRanges: Math.ceil(30/limit) } 
      });
    } catch (error) {
      logger.error('API Exception', { route: req?.path, error: error.message || error, stack: error.stack });
      console.error(error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // API: Search
  app.get('/api/search', async (req, res) => {
    try {
      const keyword = (req.query.keyword as string) || '';
      const page = parseInt(req.query.page as string) || 1;
      const limit = 20;
      const offset = (page - 1) * limit;

      const mangas = db.prepare('SELECT * FROM mangas WHERE title LIKE ? COLLATE NOCASE ORDER BY views DESC LIMIT ? OFFSET ?').all(`%${keyword}%`, limit, offset) as any[];

      const formatted = mangas.map((m: any) => {
        const tags = db.prepare('SELECT tags.name FROM tags JOIN manga_tags ON tags.id = manga_tags.tag_id WHERE manga_tags.manga_id = ?').all(m.id).map((t: any) => t.name);
        return {
          id: m.id,
          title: m.title,
          thumbnail: m.thumbnail,
          description: m.description,
          status: m.status,
          views: m.views,
          rating: m.rating,
          author: m.author,
          tags: tags
        };
      });

      res.json({ mangas: formatted, pagination: { totalItems: mangas.length, totalItemsPerPage: limit, currentPage: page, pageRanges: 1 } });
    } catch (error) {
      logger.error('API Exception', { route: req?.path, error: error.message || error, stack: error.stack });
      console.error(error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // API: Category
  app.get('/api/category/:slug', async (req, res) => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const slug = req.params.slug;
      const limit = 20;
      const offset = (page - 1) * limit;

      const mangas = db.prepare(`
        SELECT m.* FROM mangas m
        JOIN manga_tags mt ON m.id = mt.manga_id
        WHERE mt.tag_id = ?
        ORDER BY m.views DESC
        LIMIT ? OFFSET ?
      `).all(slug, limit, offset) as any[];

      const formatted = mangas.map((m: any) => {
        const tags = db.prepare('SELECT tags.name FROM tags JOIN manga_tags ON tags.id = manga_tags.tag_id WHERE manga_tags.manga_id = ?').all(m.id).map((t: any) => t.name);
        return {
          id: m.id,
          title: m.title,
          thumbnail: m.thumbnail,
          description: m.description,
          status: m.status,
          views: m.views,
          rating: m.rating,
          author: m.author,
          tags: tags
        };
      });

      res.json({ mangas: formatted, pagination: { totalItems: mangas.length, totalItemsPerPage: limit, currentPage: page, pageRanges: 1 } });
    } catch (error) {
      logger.error('API Exception', { route: req?.path, error: error.message || error, stack: error.stack });
      console.error(error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // API: Get AI Summary for Manga (Google Cloud API)
  app.get('/api/mangas/:id/ai-summary', async (req, res) => {
    try {
      const id = req.params.id;
      const manga = db.prepare('SELECT * FROM mangas WHERE id = ?').get(id) as any;
      if (!manga) return res.status(404).json({ error: 'Manga not found' });
      
      const { GoogleGenAI } = await import('@google/genai');
      const ai = new GoogleGenAI({ 
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
      });
      
      const prompt = `Title: ${manga.title}
Author: ${manga.author}
Description: ${manga.description}
Only output the summary text without any prefix, quotes, or markdown formatting. Use the same language as the title/description.`;
      
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          systemInstruction: "You are a manga expert. Provide a concise, 2-3 sentence exciting summary for the given manga details."
        }
      });
      
      res.json({ summary: response.text });
    } catch (error: any) {
      logger.error('API Exception', { route: req?.path, error: error.message || error });
      res.status(500).json({ error: 'Failed to generate AI summary' });
    }
  });

  // API: Get AI Recommendations for Manga (Google Cloud API)
  app.get('/api/mangas/:id/ai-recommendations', async (req, res) => {
    try {
      const id = req.params.id;
      const manga = db.prepare('SELECT * FROM mangas WHERE id = ?').get(id) as any;
      if (!manga) return res.status(404).json({ error: 'Manga not found' });
      
      const { GoogleGenAI, Type } = await import('@google/genai');
      const ai = new GoogleGenAI({ 
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
      });
      
      // Get similar mangas from database based on tags or just get some random ones to feed to AI
      const candidateMangas = db.prepare('SELECT id, title, description, author FROM mangas WHERE id != ? LIMIT 30').all(id) as any[];
      
      const candidatesJson = candidateMangas.map(m => ({
        id: m.id,
        title: m.title,
        description: m.description,
        author: m.author
      }));

      const prompt = `You are an expert manga recommender. 
The user is currently reading this manga:
Title: ${manga.title}
Author: ${manga.author}
Description: ${manga.description}

Here is a list of candidate mangas available in our database (in JSON format):
${JSON.stringify(candidatesJson)}

Select exactly 3 or 4 mangas from the candidate list that are the most similar in genre, theme, or feel to the currently reading manga.`;
      
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            description: "List of recommended manga IDs",
            items: {
              type: Type.STRING
            }
          }
        }
      });
      
      let recommendedIds = [];
      try {
        recommendedIds = JSON.parse(response.text || "[]");
      } catch (e) {
        logger.error('Failed to parse Gemini output', { output: response.text });
        recommendedIds = [];
      }
      
      if (!Array.isArray(recommendedIds) || recommendedIds.length === 0) {
        // Fallback: Just return first 3 candidates
        recommendedIds = candidateMangas.slice(0, 3).map(m => m.id);
      }

      const placeholders = recommendedIds.map(() => '?').join(',');
      const recommendations = db.prepare(`SELECT * FROM mangas WHERE id IN (${placeholders})`).all(...recommendedIds) as any[];
      
      const formatted = recommendations.map((m: any) => ({
        id: m.id,
        title: m.title,
        thumbnail: m.thumbnail,
        description: m.description,
        status: m.status,
        views: m.views,
        rating: m.rating,
        author: m.author,
        coverUrl: m.thumbnail
      }));
      
      res.json({ recommendations: formatted });
    } catch (error: any) {
      logger.error('API Exception', { route: req?.path, error: error.message || error });
      res.status(500).json({ error: 'Failed to generate AI recommendations' });
    }
  });

  // API: Get single manga details & chapters
  app.get('/api/mangas/:id', async (req, res) => {
    try {
      const id = req.params.id;
      // Handle batch fetch
      if (id.includes(',')) {
        const ids = id.split(',').map(s => s.trim()).filter(Boolean);
        const placeholders = ids.map(() => '?').join(',');
        const mangas = db.prepare(`SELECT * FROM mangas WHERE id IN (${placeholders})`).all(...ids) as any[];
        const formatted = mangas.map((m: any) => ({
          id: m.id,
          title: m.title,
          thumbnail: m.thumbnail,
          description: m.description,
          status: m.status,
          views: m.views,
          rating: m.rating,
          author: m.author,
          coverUrl: m.thumbnail, // mapped for frontend
        }));
        return res.json({ mangas: formatted });
      }

      const manga = db.prepare('SELECT * FROM mangas WHERE id = ?').get(id) as any;
      if (!manga) return res.status(404).json({ error: 'Manga not found' });

      manga.tags = db.prepare('SELECT tags.name FROM tags JOIN manga_tags ON tags.id = manga_tags.tag_id WHERE manga_tags.manga_id = ?').all(id).map((t: any) => t.name);

      const chapters = db.prepare('SELECT * FROM chapters WHERE manga_id = ? ORDER BY chapter_number DESC').all(id).map((c: any) => ({
        id: c.id,
        mangaId: c.manga_id,
        title: c.title,
        chapterNumber: c.chapter_number,
        url: c.url
      }));

      res.json({ manga, chapters });
    } catch (error) {
      logger.error('API Exception', { route: req?.path, error: error.message || error, stack: error.stack });
      console.error(error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // API: Get chapter images
  app.get('/api/chapters/:id/images', async (req, res) => {
    try {
      const chapterId = req.params.id;
      const images = db.prepare('SELECT * FROM chapter_images WHERE chapter_id = ? ORDER BY page_number ASC').all(chapterId).map((img: any) => ({
        id: img.id,
        image_url: img.image_url,
        page_number: img.page_number
      }));

      return res.json({
        chapter: { id: chapterId },
        images
      });
    } catch (error) {
      logger.error('API Exception', { route: req?.path, error: error.message || error, stack: error.stack });
      console.error(error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // API: Get comments
  app.get('/api/comments', (req, res) => {
    try {
      const mangaId = req.query.manga_id as string;
      const chapterId = req.query.chapter_id as string;
      
      let query = `
        SELECT c.*, u.email as user_email
        FROM comments c
        JOIN users u ON c.user_id = u.id
        WHERE c.manga_id = ?
      `;
      const args: any[] = [mangaId];

      if (chapterId) {
        query += ' AND c.chapter_id = ?';
        args.push(chapterId);
      } else {
        query += ' AND c.chapter_id IS NULL';
      }

      query += ' ORDER BY c.created_at DESC';

      const comments = db.prepare(query).all(...args);
      res.json(comments);
    } catch (e: any) {
      logger.error('API Exception', { route: req?.path, error: e.message || e, stack: e.stack });
      res.status(500).json({ error: e.message });
    }
  });

  // API: Post comment
  app.post('/api/comments', (req, res) => {
    try {
      const uid = (req as any).uid;
      if (!uid) return res.status(401).json({ error: 'Unauthorized' });

      const { manga_id, chapter_id, content } = req.body;
      if (!manga_id || !content) return res.status(400).json({ error: 'Missing fields' });

      db.prepare('INSERT INTO comments (manga_id, chapter_id, user_id, content) VALUES (?, ?, ?, ?)').run(
        manga_id, chapter_id || null, uid, content
      );
      res.json({ success: true });
    } catch (e: any) {
      logger.error('API Exception', { route: req?.path, error: e.message || e, stack: e.stack });
      res.status(500).json({ error: e.message });
    }
  });

  // API: Post report
  app.post('/api/reports', (req, res) => {
    try {
      const uid = (req as any).uid;
      if (!uid) return res.status(401).json({ error: 'Unauthorized' });

      const { target_type, target_id, reason } = req.body;
      if (!target_type || !target_id || !reason) return res.status(400).json({ error: 'Missing fields' });

      db.prepare('INSERT INTO reports (target_type, target_id, user_id, reason) VALUES (?, ?, ?, ?)').run(
        target_type, target_id, uid, reason
      );
      res.json({ success: true });
    } catch (e: any) {
      logger.error('API Exception', { route: req?.path, error: e.message || e, stack: e.stack });
      res.status(500).json({ error: e.message });
    }
  });

  // API: Admin Get Comments
  app.get('/api/admin/comments', (req, res) => {
    try {
      const uid = (req as any).uid;
      const user = db.prepare('SELECT role FROM users WHERE id = ?').get(uid) as any;
      if (!user || user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });

      const comments = db.prepare(`
        SELECT c.*, u.email as user_email, m.title as manga_title, ch.chapter_number
        FROM comments c
        JOIN users u ON c.user_id = u.id
        LEFT JOIN mangas m ON c.manga_id = m.id
        LEFT JOIN chapters ch ON c.chapter_id = ch.id
        ORDER BY c.created_at DESC
      `).all();
      res.json(comments);
    } catch (e: any) {
      logger.error('API Exception', { route: req?.path, error: e.message || e, stack: e.stack });
      res.status(500).json({ error: e.message });
    }
  });

  // API: Admin Delete Comment
  app.delete('/api/admin/comments/:id', (req, res) => {
    try {
      const uid = (req as any).uid;
      const user = db.prepare('SELECT role FROM users WHERE id = ?').get(uid) as any;
      if (!user || user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });

      db.prepare('DELETE FROM comments WHERE id = ?').run(req.params.id);
      res.json({ success: true });
    } catch (e: any) {
      logger.error('API Exception', { route: req?.path, error: e.message || e, stack: e.stack });
      res.status(500).json({ error: e.message });
    }
  });

  // API: Admin Get Reports
  app.get('/api/admin/reports', (req, res) => {
    try {
      const uid = (req as any).uid;
      const user = db.prepare('SELECT role FROM users WHERE id = ?').get(uid) as any;
      if (!user || user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });

      const reports = db.prepare(`
        SELECT r.*, u.email as user_email
        FROM reports r
        JOIN users u ON r.user_id = u.id
        ORDER BY r.created_at DESC
      `).all();
      res.json(reports);
    } catch (e: any) {
      logger.error('API Exception', { route: req?.path, error: e.message || e, stack: e.stack });
      res.status(500).json({ error: e.message });
    }
  });

  // API: Admin Update Report status
  app.put('/api/admin/reports/:id/status', (req, res) => {
    try {
      const uid = (req as any).uid;
      const user = db.prepare('SELECT role FROM users WHERE id = ?').get(uid) as any;
      if (!user || user.role !== 'admin') return res.status(403).json({ error: 'Forbidden' });

      const { status } = req.body;
      db.prepare('UPDATE reports SET status = ? WHERE id = ?').run(status, req.params.id);
      res.json({ success: true });
    } catch (e: any) {
      logger.error('API Exception', { route: req?.path, error: e.message || e, stack: e.stack });
      res.status(500).json({ error: e.message });
    }
  });

  
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    logger.error('Unhandled Exception', {
      method: req.method,
      url: req.url,
      error: err.message,
      stack: err.stack,
    });
    res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' });
  });

  // Vite middleware for development

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch(console.error);

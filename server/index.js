const express = require('express');
const multer = require('multer');
const cors = require('cors');
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3000;

// ─── Middleware ───────────────────────────────────────────────
app.use(cors());
app.use(express.json());

// ─── Data Paths ──────────────────────────────────────────────
const DATA_DIR = path.join(__dirname, 'data');
const NOTES_FILE = path.join(DATA_DIR, 'notes.json');
const UPLOADS_DIR = path.join(__dirname, 'uploads');

// Ensure directories exist
(async () => {
  await fsp.mkdir(DATA_DIR, { recursive: true });
  await fsp.mkdir(UPLOADS_DIR, { recursive: true });
})();

// ─── File Validation ─────────────────────────────────────────
const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB

const ALLOWED_MIME_TYPES = {
  // Images
  'image/jpeg': true, 'image/png': true, 'image/gif': true,
  'image/webp': true, 'image/svg+xml': true, 'image/bmp': true,
  // Audio
  'audio/mpeg': true, 'audio/wav': true, 'audio/ogg': true,
  'audio/flac': true, 'audio/aac': true, 'audio/mp4': true,
  'audio/x-m4a': true, 'audio/webm': true,
  // Documents
  'application/pdf': true,
  'application/msword': true,
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': true,
  'application/vnd.ms-excel': true,
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': true,
  'application/vnd.ms-powerpoint': true,
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': true,
  'text/plain': true,
  'text/csv': true,
  // Archives
  'application/zip': true,
  'application/x-rar-compressed': true,
  'application/x-7z-compressed': true,
  'application/gzip': true,
  'application/x-tar': true,
};

// ─── Multer Config ───────────────────────────────────────────
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_MIME_TYPES[file.mimetype]) {
      cb(null, true);
    } else {
      cb(new Error(`不支持的文件类型: ${file.mimetype}`));
    }
  },
});

// ─── Data Helpers ────────────────────────────────────────────
async function loadNotes() {
  try {
    const data = await fsp.readFile(NOTES_FILE, 'utf-8');
    return JSON.parse(data);
  } catch {
    return {};
  }
}

async function saveNotes(notes) {
  await fsp.writeFile(NOTES_FILE, JSON.stringify(notes, null, 2), 'utf-8');
}

// ─── API Routes ──────────────────────────────────────────────

// Check if note exists (lightweight)
app.get('/api/notes/:key', async (req, res) => {
  try {
    const notes = await loadNotes();
    const note = notes[req.params.key];
    if (!note) {
      return res.json({ exists: false });
    }
    res.json({
      exists: true,
      key: note.key,
      text: note.text || '',
      editable: note.editable,
      fileCount: (note.files || []).length,
      files: (note.files || []).map(f => ({
        id: f.id, name: f.name, size: f.size, type: f.type, uploadedAt: f.uploadedAt
      })),
      createdAt: note.createdAt,
      updatedAt: note.updatedAt,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '服务器错误' });
  }
});

// Create a new note (with optional initial text)
app.post('/api/notes', async (req, res) => {
  try {
    const { key, text = '', editable = true } = req.body;
    if (!key || typeof key !== 'string' || key.trim().length === 0) {
      return res.status(400).json({ error: '密钥不能为空' });
    }
    if (key.length > 100) {
      return res.status(400).json({ error: '密钥过长' });
    }
    const notes = await loadNotes();
    if (notes[key]) {
      return res.status(409).json({ error: '该密钥已存在' });
    }
    const now = new Date().toISOString();
    notes[key] = {
      key, text, editable,
      files: [],
      createdAt: now,
      updatedAt: now,
    };
    await saveNotes(notes);
    res.json({ success: true, key });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '服务器错误' });
  }
});

// Update note text / editable
app.put('/api/notes/:key', async (req, res) => {
  try {
    const { text, editable } = req.body;
    const notes = await loadNotes();
    if (!notes[req.params.key]) {
      return res.status(404).json({ error: '便签不存在' });
    }
    if (text !== undefined) {
      if (typeof text !== 'string' || text.length > 50000) {
        return res.status(400).json({ error: '文本内容无效或超长（最大50000字符）' });
      }
      notes[req.params.key].text = text;
    }
    if (editable !== undefined) {
      notes[req.params.key].editable = !!editable;
    }
    notes[req.params.key].updatedAt = new Date().toISOString();
    await saveNotes(notes);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '服务器错误' });
  }
});

// Upload files to a note
app.post('/api/notes/:key/files', upload.array('files', 20), async (req, res) => {
  try {
    const notes = await loadNotes();
    if (!notes[req.params.key]) {
      return res.status(404).json({ error: '便签不存在' });
    }
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: '请选择文件' });
    }
    if (!notes[req.params.key].files) notes[req.params.key].files = [];
    for (const file of req.files) {
      const fileId = uuidv4();
      // multer/busboy may parse UTF-8 multipart filenames as latin1.
      // Re-decode so Chinese and other non-ASCII names display correctly.
      const originalName = Buffer.from(file.originalname, 'latin1').toString('utf-8');
      const ext = path.extname(originalName);
      const savedName = fileId + ext;
      await fsp.writeFile(path.join(UPLOADS_DIR, savedName), file.buffer);
      notes[req.params.key].files.push({
        id: fileId,
        name: originalName,
        size: file.size,
        type: file.mimetype,
        savedName,
        uploadedAt: new Date().toISOString(),
      });
    }
    notes[req.params.key].updatedAt = new Date().toISOString();
    await saveNotes(notes);
    res.json({
      success: true,
      files: notes[req.params.key].files.map(f => ({
        id: f.id, name: f.name, size: f.size, type: f.type, uploadedAt: f.uploadedAt
      })),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '服务器错误' });
  }
});

// Download / access a file
app.get('/api/files/:noteKey/:fileId', async (req, res) => {
  try {
    const notes = await loadNotes();
    const note = notes[req.params.noteKey];
    if (!note) return res.status(404).json({ error: '便签不存在' });
    const file = (note.files || []).find(f => f.id === req.params.fileId);
    if (!file) return res.status(404).json({ error: '文件不存在' });
    const filePath = path.join(UPLOADS_DIR, file.savedName);
    // RFC 5987 encoding for non-ASCII filenames (Chinese etc.)
    const asciiName = Buffer.from(file.name, 'binary').toString('ascii');
    const isAscii = /^[\x20-\x7E]*$/.test(file.name);
    if (isAscii) {
      res.setHeader('Content-Disposition', `attachment; filename="${file.name}"`);
    } else {
      const encoded = encodeURIComponent(file.name).replace(/['()]/g, x => '%' + x.charCodeAt(0).toString(16)).replace(/\*/g, '%2A');
      res.setHeader('Content-Disposition', `attachment; filename="${asciiName || 'download'}"; filename*=UTF-8''${encoded}`);
    }
    res.setHeader('Content-Type', file.type || 'application/octet-stream');
    const stream = fs.createReadStream(filePath);
    stream.pipe(res);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '服务器错误' });
  }
});

// Delete a single file
app.delete('/api/files/:noteKey/:fileId', async (req, res) => {
  try {
    const notes = await loadNotes();
    if (!notes[req.params.noteKey]) {
      return res.status(404).json({ error: '便签不存在' });
    }
    const fileIndex = (notes[req.params.noteKey].files || []).findIndex(f => f.id === req.params.fileId);
    if (fileIndex === -1) {
      return res.status(404).json({ error: '文件不存在' });
    }
    const file = notes[req.params.noteKey].files[fileIndex];
    try { await fsp.unlink(path.join(UPLOADS_DIR, file.savedName)); } catch {}
    notes[req.params.noteKey].files.splice(fileIndex, 1);
    notes[req.params.noteKey].updatedAt = new Date().toISOString();
    await saveNotes(notes);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '服务器错误' });
  }
});

// Delete entire note
app.delete('/api/notes/:key', async (req, res) => {
  try {
    const notes = await loadNotes();
    if (!notes[req.params.key]) {
      return res.status(404).json({ error: '便签不存在' });
    }
    for (const file of (notes[req.params.key].files || [])) {
      try { await fsp.unlink(path.join(UPLOADS_DIR, file.savedName)); } catch {}
    }
    delete notes[req.params.key];
    await saveNotes(notes);
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: '服务器错误' });
  }
});

// Multer error handler
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: '文件大小超过20MB限制' });
    }
    return res.status(400).json({ error: err.message });
  }
  if (err) {
    return res.status(400).json({ error: err.message });
  }
  next();
});

// ─── Serve Vue Build (SPA) ──────────────────────────────────
const distPath = path.join(__dirname, '..', 'client', 'dist');
app.use(express.static(distPath));
app.get('*', (req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

// ─── Start ───────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`✨ 云便签服务已启动: http://localhost:${PORT}`);
});

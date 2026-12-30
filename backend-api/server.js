const express = require("express");
const multer = require("multer");
const cors = require("cors");
const { v4: uuidv4 } = require("uuid");
const path = require("path");
const fs = require("fs");
const nodemailer = require("nodemailer");

const app = express();
const PORT = process.env.PORT || 4566;

// ── Storage setup ──────────────────────────────────────────────
const UPLOAD_DIR = path.join(__dirname, "uploads");
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// In-memory file registry (acts as S3 metadata store)
let fileRegistry = {};

// ── Middleware ─────────────────────────────────────────────────
app.use(cors({ origin: "*", methods: ["GET","POST","PUT","DELETE","OPTIONS"], allowedHeaders: ["*"] }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`)
  })
});

// ── Health check ───────────────────────────────────────────────
app.get("/health", (req, res) => {
  res.json({ status: "running", services: { s3: "available", sqs: "available", ses: "available" } });
});

app.get("/_localstack/health", (req, res) => {
  res.json({ status: "running", services: { s3: "available", sqs: "available", ses: "available" } });
});

// ── UPLOAD: Get pre-signed URL (we return a direct upload URL) ─
app.post("/api/upload", (req, res) => {
  const { fileName, fileType, fileSize, userEmail } = req.body;
  if (!fileName || !fileType) return res.status(400).json({ error: "fileName and fileType required" });

  const key = `uploads/${Date.now()}-${fileName}`;
  const fileId = uuidv4();

  // Store metadata
  fileRegistry[key] = { key, fileName, fileType, fileSize, userEmail, fileId, createdAt: new Date().toISOString() };

  // Return upload URL pointing to our own /upload-direct endpoint
  const baseUrl = process.env.RAILWAY_STATIC_URL
    ? `https://${process.env.RAILWAY_STATIC_URL}`
    : `http://localhost:${PORT}`;

  const uploadUrl = `${baseUrl}/api/upload-direct?key=${encodeURIComponent(key)}&fileId=${fileId}`;

  // Send email notification
  if (userEmail) {
    sendEmail(userEmail, "✅ File Upload Queued", `Your file "${fileName}" is being uploaded to Cloud Files.`);
  }

  res.json({ uploadUrl, key, message: "Upload URL generated" });
});

// ── UPLOAD DIRECT: Receives the actual file binary ─────────────
app.put("/api/upload-direct", upload.single("file"), (req, res) => {
  const key = decodeURIComponent(req.query.key || "");
  const fileId = req.query.fileId;

  // For PUT with raw body (browser direct upload)
  if (!req.file) {
    // Raw binary upload
    const filePath = path.join(UPLOAD_DIR, `${fileId}-${path.basename(key)}`);
    const chunks = [];
    req.on("data", chunk => chunks.push(chunk));
    req.on("end", () => {
      fs.writeFileSync(filePath, Buffer.concat(chunks));
      if (fileRegistry[key]) fileRegistry[key].filePath = filePath;
      res.status(200).send("OK");
    });
    return;
  }

  if (fileRegistry[key]) fileRegistry[key].filePath = req.file.path;
  res.status(200).send("OK");
});

// ── LIST FILES ─────────────────────────────────────────────────
app.get("/api/list-files", (req, res) => {
  const baseUrl = process.env.RAILWAY_STATIC_URL
    ? `https://${process.env.RAILWAY_STATIC_URL}`
    : `http://localhost:${PORT}`;

  const files = Object.values(fileRegistry).map(f => ({
    key: f.key,
    fileName: f.fileName,
    size: f.fileSize || 0,
    lastModified: f.createdAt,
    url: `${baseUrl}/api/file?key=${encodeURIComponent(f.key)}`
  }));

  res.json({ files });
});

// ── DOWNLOAD ───────────────────────────────────────────────────
app.get("/api/download", (req, res) => {
  const key = decodeURIComponent(req.query.key || "");
  const file = fileRegistry[key];

  if (!file) return res.status(404).json({ error: "File not found" });

  const baseUrl = process.env.RAILWAY_STATIC_URL
    ? `https://${process.env.RAILWAY_STATIC_URL}`
    : `http://localhost:${PORT}`;

  const downloadUrl = `${baseUrl}/api/file?key=${encodeURIComponent(key)}&download=1`;
  res.json({ downloadUrl, key });
});

// ── SERVE FILE ─────────────────────────────────────────────────
app.get("/api/file", (req, res) => {
  const key = decodeURIComponent(req.query.key || "");
  const file = fileRegistry[key];

  if (!file || !file.filePath || !fs.existsSync(file.filePath)) {
    return res.status(404).json({ error: "File not found" });
  }

  if (req.query.download) {
    res.setHeader("Content-Disposition", `attachment; filename="${file.fileName}"`);
  }
  res.setHeader("Content-Type", file.fileType || "application/octet-stream");
  res.sendFile(file.filePath);
});

// ── DELETE ─────────────────────────────────────────────────────
app.post("/api/delete", (req, res) => {
  const { key } = req.body;
  const file = fileRegistry[key];

  if (!file) return res.status(404).json({ error: "File not found" });

  if (file.filePath && fs.existsSync(file.filePath)) {
    fs.unlinkSync(file.filePath);
  }
  delete fileRegistry[key];
  res.json({ message: "File deleted", key });
});

// ── SHARE ──────────────────────────────────────────────────────
app.post("/api/share", (req, res) => {
  const { key, recipientEmail, senderEmail, expiresIn = 86400 } = req.body;
  const file = fileRegistry[key];

  if (!file) return res.status(404).json({ error: "File not found" });

  const baseUrl = process.env.RAILWAY_STATIC_URL
    ? `https://${process.env.RAILWAY_STATIC_URL}`
    : `http://localhost:${PORT}`;

  const shareUrl = `${baseUrl}/api/file?key=${encodeURIComponent(key)}`;
  const expiresAt = new Date(Date.now() + expiresIn * 1000).toISOString();

  if (recipientEmail) {
    sendEmail(
      recipientEmail,
      `📂 ${senderEmail || "Someone"} shared a file with you`,
      `Download "${file.fileName}" here: ${shareUrl}\n\nExpires: ${expiresAt}`
    );
  }

  res.json({ shareUrl, fileName: file.fileName, expiresAt, message: "Share link generated" });
});

// ── EMAIL (via Gmail SMTP or just log) ─────────────────────────
async function sendEmail(to, subject, text) {
  try {
    if (process.env.SMTP_USER && process.env.SMTP_PASS) {
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      });
      await transporter.sendMail({ from: process.env.SMTP_USER, to, subject, text });
      console.log(`Email sent to ${to}: ${subject}`);
    } else {
      console.log(`[EMAIL MOCK] To: ${to} | Subject: ${subject}`);
    }
  } catch (err) {
    console.error("Email error:", err.message);
  }
}

// ── Start server ───────────────────────────────────────────────
app.listen(PORT, "0.0.0.0", () => {
  console.log(`✅ Cloud Files API running on port ${PORT}`);
  console.log(`   Health: http://localhost:${PORT}/health`);
});

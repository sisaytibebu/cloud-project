import axios from "axios";

// In Vercel: API routes are at /api/*  (same domain, no CORS issues)
// In local dev: proxied via package.json proxy to localhost:3000
const API = "/api";

async function call(endpoint, method = "GET", body = null, params = null) {
  try {
    const res = await axios({
      method,
      url: `${API}${endpoint}`,
      data: body,
      params,
      headers: { "Content-Type": "application/json" },
    });
    return res.data;
  } catch (err) {
    const msg = err.response?.data?.error || err.message;
    throw new Error(msg);
  }
}

// --- Upload: get pre-signed S3 URL (via LocalStack through Vercel API)
export async function getUploadUrl(fileName, fileType, fileSize, userEmail) {
  return call("/upload", "POST", { fileName, fileType, fileSize, userEmail });
}

// --- Upload file directly to S3 pre-signed URL
export async function uploadFileToS3(uploadUrl, file) {
  await axios.put(uploadUrl, file, { headers: { "Content-Type": file.type } });
}

// --- List files from S3
export async function listFiles() {
  return call("/list-files", "GET", null, { prefix: "uploads/" });
}

// --- Get download URL
export async function getDownloadUrl(key) {
  return call("/download", "GET", null, { key });
}

// --- Delete file
export async function deleteFile(key) {
  return call("/delete", "POST", { key });
}

// --- Share file (generates link + sends SQS → SES email)
export async function shareFile(key, recipientEmail, senderEmail, expiresIn = 86400) {
  return call("/share", "POST", { key, recipientEmail, senderEmail, expiresIn });
}

import axios from "axios";

// Local: calls go to Express API routes served by Vercel dev or directly
// The Vercel API routes proxy to LocalStack at http://localhost:4566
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
    throw new Error(err.response?.data?.error || err.message);
  }
}

export async function getUploadUrl(fileName, fileType, fileSize, userEmail) {
  return call("/upload", "POST", { fileName, fileType, fileSize, userEmail });
}

export async function uploadFileToS3(uploadUrl, file) {
  await axios.put(uploadUrl, file, { headers: { "Content-Type": file.type } });
}

export async function listFiles() {
  return call("/list-files", "GET");
}

export async function getDownloadUrl(key) {
  return call("/download", "GET", null, { key });
}

export async function deleteFile(key) {
  return call("/delete", "POST", { key });
}

export async function shareFile(key, recipientEmail, senderEmail, expiresIn = 86400) {
  return call("/share", "POST", { key, recipientEmail, senderEmail, expiresIn });
}

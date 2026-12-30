import axios from "axios";

// LocalStack Lambda URLs via API Gateway
const BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:4566";
const REGION = "us-east-1";
const ACCOUNT = "000000000000";

// Direct Lambda function URL pattern for LocalStack
const lambdaUrl = (funcName) =>
  `${BASE_URL}/2015-03-31/functions/${funcName}/invocations`;

// Helper: invoke a Lambda and parse the response
async function invokeLambda(funcName, payload) {
  const res = await axios.post(lambdaUrl(funcName), payload, {
    headers: { "Content-Type": "application/json" },
  });
  // Lambda returns body as a string inside statusCode/body envelope
  const data = typeof res.data.body === "string" ? JSON.parse(res.data.body) : res.data;
  if (res.data.statusCode && res.data.statusCode >= 400) {
    throw new Error(data.error || "Lambda error");
  }
  return data;
}

// --- Upload ---
export async function getUploadUrl(fileName, fileType, fileSize, userEmail) {
  return invokeLambda("upload", { body: JSON.stringify({ fileName, fileType, fileSize, userEmail }) });
}

export async function uploadFileToS3(uploadUrl, file) {
  await axios.put(uploadUrl, file, {
    headers: { "Content-Type": file.type },
  });
}

// --- List Files ---
export async function listFiles() {
  return invokeLambda("list-files", { queryStringParameters: { prefix: "uploads/" } });
}

// --- Download ---
export async function getDownloadUrl(key) {
  return invokeLambda("download", { queryStringParameters: { key } });
}

// --- Delete ---
export async function deleteFile(key) {
  return invokeLambda("delete", { body: JSON.stringify({ key }) });
}

// --- Share ---
export async function shareFile(key, recipientEmail, senderEmail, expiresIn = 86400) {
  return invokeLambda("share", { body: JSON.stringify({ key, recipientEmail, senderEmail, expiresIn }) });
}

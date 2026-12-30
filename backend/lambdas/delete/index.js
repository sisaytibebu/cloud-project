const AWS = require("aws-sdk");

const s3 = new AWS.S3({
  endpoint: process.env.AWS_ENDPOINT || "http://localstack:4566",
  region: process.env.AWS_REGION || "us-east-1",
  s3ForcePathStyle: true,
});

const BUCKET_NAME = process.env.BUCKET_NAME || "cloud-storage-bucket";

exports.handler = async (event) => {
  try {
    const body = typeof event.body === "string" ? JSON.parse(event.body) : event.body;
    const key = body?.key || event.queryStringParameters?.key;

    if (!key) {
      return response(400, { error: "File key is required" });
    }

    // Verify file exists before deletion
    await s3.headObject({ Bucket: BUCKET_NAME, Key: key }).promise();

    await s3.deleteObject({ Bucket: BUCKET_NAME, Key: key }).promise();

    return response(200, {
      message: "File deleted successfully",
      key,
    });
  } catch (err) {
    if (err.code === "NotFound") {
      return response(404, { error: "File not found" });
    }
    console.error("Delete Lambda error:", err);
    return response(500, { error: "Failed to delete file", details: err.message });
  }
};

function response(statusCode, body) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
    },
    body: JSON.stringify(body),
  };
}

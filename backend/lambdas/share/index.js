const AWS = require("aws-sdk");

const s3 = new AWS.S3({
  endpoint: process.env.AWS_ENDPOINT || "http://localstack:4566",
  region: process.env.AWS_REGION || "us-east-1",
  s3ForcePathStyle: true,
});

const sqs = new AWS.SQS({
  endpoint: process.env.AWS_ENDPOINT || "http://localstack:4566",
  region: process.env.AWS_REGION || "us-east-1",
});

const BUCKET_NAME = process.env.BUCKET_NAME || "cloud-storage-bucket";
const QUEUE_URL = process.env.QUEUE_URL;

exports.handler = async (event) => {
  try {
    const body = typeof event.body === "string" ? JSON.parse(event.body) : event.body;
    const { key, expiresIn = 86400, recipientEmail, senderEmail } = body;

    if (!key) {
      return response(400, { error: "File key is required" });
    }

    // Verify the file exists
    await s3.headObject({ Bucket: BUCKET_NAME, Key: key }).promise();

    // Generate shareable pre-signed URL (default 24 hours)
    const shareUrl = s3.getSignedUrl("getObject", {
      Bucket: BUCKET_NAME,
      Key: key,
      Expires: expiresIn,
    });

    const fileName = key.split("/").pop().replace(/^\d+-/, "");
    const expiresAt = new Date(Date.now() + expiresIn * 1000).toISOString();

    // Notify via SQS if recipient email provided
    if (QUEUE_URL && recipientEmail) {
      await sqs
        .sendMessage({
          QueueUrl: QUEUE_URL,
          MessageBody: JSON.stringify({
            eventType: "FILE_SHARED",
            fileName,
            shareUrl,
            recipientEmail,
            senderEmail,
            expiresAt,
            timestamp: new Date().toISOString(),
          }),
        })
        .promise();
    }

    return response(200, {
      shareUrl,
      fileName,
      expiresAt,
      message: "Shareable link generated successfully",
    });
  } catch (err) {
    if (err.code === "NotFound") {
      return response(404, { error: "File not found" });
    }
    console.error("Share Lambda error:", err);
    return response(500, { error: "Failed to generate share link", details: err.message });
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

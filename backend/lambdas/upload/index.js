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
    const { fileName, fileType, fileSize, userEmail } = body;

    if (!fileName || !fileType) {
      return response(400, { error: "fileName and fileType are required" });
    }

    const key = `uploads/${Date.now()}-${fileName}`;

    // Generate a pre-signed URL for direct browser-to-S3 upload
    const uploadUrl = s3.getSignedUrl("putObject", {
      Bucket: BUCKET_NAME,
      Key: key,
      ContentType: fileType,
      Expires: 300, // 5 minutes
    });

    // Send event to SQS so the notify Lambda can send an email
    if (QUEUE_URL && userEmail) {
      await sqs
        .sendMessage({
          QueueUrl: QUEUE_URL,
          MessageBody: JSON.stringify({
            eventType: "FILE_UPLOADED",
            fileName,
            fileSize,
            userEmail,
            key,
            timestamp: new Date().toISOString(),
          }),
        })
        .promise();
    }

    return response(200, {
      uploadUrl,
      key,
      message: "Pre-signed upload URL generated successfully",
    });
  } catch (err) {
    console.error("Upload Lambda error:", err);
    return response(500, { error: "Internal server error", details: err.message });
  }
};

function response(statusCode, body) {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "*",
    },
    body: JSON.stringify(body),
  };
}

const AWS = require("aws-sdk");

const s3 = new AWS.S3({
  endpoint: process.env.LOCALSTACK_URL || "http://localhost:4566",
  region: "us-east-1",
  accessKeyId: "test",
  secretAccessKey: "test",
  s3ForcePathStyle: true,
});

const sqs = new AWS.SQS({
  endpoint: process.env.LOCALSTACK_URL || "http://localhost:4566",
  region: "us-east-1",
  accessKeyId: "test",
  secretAccessKey: "test",
});

const BUCKET = process.env.BUCKET_NAME || "cloud-storage-bucket";
const QUEUE_URL = process.env.QUEUE_URL || "http://localhost:4566/000000000000/file-events-queue";

module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(200).end();

  try {
    const { fileName, fileType, fileSize, userEmail } = req.body;
    if (!fileName || !fileType) return res.status(400).json({ error: "fileName and fileType required" });

    const key = `uploads/${Date.now()}-${fileName}`;
    const uploadUrl = s3.getSignedUrl("putObject", {
      Bucket: BUCKET, Key: key, ContentType: fileType, Expires: 300,
    });

    if (userEmail) {
      await sqs.sendMessage({
        QueueUrl: QUEUE_URL,
        MessageBody: JSON.stringify({ eventType: "FILE_UPLOADED", fileName, fileSize, userEmail, key, timestamp: new Date().toISOString() }),
      }).promise();
    }

    res.json({ uploadUrl, key, message: "Upload URL generated" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

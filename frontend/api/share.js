const { s3, sqs } = require("./_aws");
const BUCKET = process.env.BUCKET_NAME || "cloud-storage-bucket";
const QUEUE_URL = process.env.QUEUE_URL;

module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  if (req.method === "OPTIONS") return res.status(200).end();

  try {
    const { key, expiresIn = 86400, recipientEmail, senderEmail } = req.body;
    if (!key) return res.status(400).json({ error: "key is required" });

    await s3.headObject({ Bucket: BUCKET, Key: key }).promise();
    const shareUrl = s3.getSignedUrl("getObject", { Bucket: BUCKET, Key: key, Expires: expiresIn });
    const fileName = key.split("/").pop().replace(/^\d+-/, "");
    const expiresAt = new Date(Date.now() + expiresIn * 1000).toISOString();

    if (recipientEmail && QUEUE_URL) {
      await sqs.sendMessage({
        QueueUrl: QUEUE_URL,
        MessageBody: JSON.stringify({ eventType: "FILE_SHARED", fileName, shareUrl, recipientEmail, senderEmail, expiresAt }),
      }).promise();
    }

    res.json({ shareUrl, fileName, expiresAt, message: "Share link generated" });
  } catch (err) {
    if (err.code === "NotFound") return res.status(404).json({ error: "File not found" });
    res.status(500).json({ error: err.message });
  }
};

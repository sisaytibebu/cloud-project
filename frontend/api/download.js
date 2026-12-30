const AWS = require("aws-sdk");

const s3 = new AWS.S3({
  endpoint: process.env.LOCALSTACK_URL || "http://localhost:4566",
  region: "us-east-1",
  accessKeyId: "test",
  secretAccessKey: "test",
  s3ForcePathStyle: true,
});

const BUCKET = process.env.BUCKET_NAME || "cloud-storage-bucket";

module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  if (req.method === "OPTIONS") return res.status(200).end();

  try {
    const key = req.query.key;
    if (!key) return res.status(400).json({ error: "key is required" });

    await s3.headObject({ Bucket: BUCKET, Key: key }).promise();
    const downloadUrl = s3.getSignedUrl("getObject", {
      Bucket: BUCKET, Key: key, Expires: 300,
      ResponseContentDisposition: `attachment; filename="${key.split("/").pop()}"`,
    });
    res.json({ downloadUrl, key });
  } catch (err) {
    if (err.code === "NotFound") return res.status(404).json({ error: "File not found" });
    res.status(500).json({ error: err.message });
  }
};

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
    const data = await s3.listObjectsV2({ Bucket: BUCKET, Prefix: "uploads/" }).promise();
    const files = (data.Contents || []).map((item) => ({
      key: item.Key,
      fileName: item.Key.replace("uploads/", "").replace(/^\d+-/, ""),
      size: item.Size,
      lastModified: item.LastModified,
      url: s3.getSignedUrl("getObject", { Bucket: BUCKET, Key: item.Key, Expires: 3600 }),
    }));
    res.json({ files });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

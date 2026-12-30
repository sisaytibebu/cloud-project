const { s3 } = require("./_aws");
const BUCKET = process.env.BUCKET_NAME || "cloud-storage-bucket";

module.exports = async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  if (req.method === "OPTIONS") return res.status(200).end();

  try {
    const { key } = req.body;
    if (!key) return res.status(400).json({ error: "key is required" });

    await s3.headObject({ Bucket: BUCKET, Key: key }).promise();
    await s3.deleteObject({ Bucket: BUCKET, Key: key }).promise();
    res.json({ message: "File deleted", key });
  } catch (err) {
    if (err.code === "NotFound") return res.status(404).json({ error: "File not found" });
    res.status(500).json({ error: err.message });
  }
};

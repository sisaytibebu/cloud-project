const AWS = require("aws-sdk");

const s3 = new AWS.S3({
  endpoint: process.env.AWS_ENDPOINT || "http://localstack:4566",
  region: process.env.AWS_REGION || "us-east-1",
  s3ForcePathStyle: true,
});

const BUCKET_NAME = process.env.BUCKET_NAME || "cloud-storage-bucket";

exports.handler = async (event) => {
  try {
    const prefix = event.queryStringParameters?.prefix || "uploads/";

    const data = await s3
      .listObjectsV2({ Bucket: BUCKET_NAME, Prefix: prefix })
      .promise();

    const files = (data.Contents || []).map((item) => ({
      key: item.Key,
      fileName: item.Key.replace(prefix, "").replace(/^\d+-/, ""),
      size: item.Size,
      lastModified: item.LastModified,
      url: s3.getSignedUrl("getObject", {
        Bucket: BUCKET_NAME,
        Key: item.Key,
        Expires: 3600,
      }),
    }));

    return response(200, { files });
  } catch (err) {
    console.error("List Lambda error:", err);
    return response(500, { error: "Failed to list files", details: err.message });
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

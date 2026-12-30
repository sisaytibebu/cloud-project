const AWS = require("aws-sdk");

const s3 = new AWS.S3({
  endpoint: process.env.AWS_ENDPOINT || "http://localstack:4566",
  region: process.env.AWS_REGION || "us-east-1",
  s3ForcePathStyle: true,
});

const BUCKET_NAME = process.env.BUCKET_NAME || "cloud-storage-bucket";

exports.handler = async (event) => {
  try {
    const key = decodeURIComponent(
      event.pathParameters?.key || event.queryStringParameters?.key || ""
    );

    if (!key) {
      return response(400, { error: "File key is required" });
    }

    // Verify the object exists first
    await s3.headObject({ Bucket: BUCKET_NAME, Key: key }).promise();

    const downloadUrl = s3.getSignedUrl("getObject", {
      Bucket: BUCKET_NAME,
      Key: key,
      Expires: 300, // 5 minutes
      ResponseContentDisposition: `attachment; filename="${key.split("/").pop()}"`,
    });

    return response(200, { downloadUrl, key });
  } catch (err) {
    if (err.code === "NotFound") {
      return response(404, { error: "File not found" });
    }
    console.error("Download Lambda error:", err);
    return response(500, { error: "Failed to generate download URL", details: err.message });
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

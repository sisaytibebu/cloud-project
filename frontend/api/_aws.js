const AWS = require("aws-sdk");

const ENDPOINT = process.env.LOCALSTACK_URL || "http://localhost:4566";

const config = {
  endpoint: ENDPOINT,
  region: "us-east-1",
  accessKeyId: "test",
  secretAccessKey: "test",
  s3ForcePathStyle: true,
};

module.exports = {
  s3: new AWS.S3(config),
  sqs: new AWS.SQS(config),
  ses: new AWS.SES(config),
  BUCKET: process.env.BUCKET_NAME || "cloud-storage-bucket",
  QUEUE_URL: process.env.QUEUE_URL || "http://localhost:4566/000000000000/file-events-queue",
};

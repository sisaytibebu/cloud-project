const AWS = require("aws-sdk");

const LOCALSTACK_URL = process.env.LOCALSTACK_URL || "http://localhost:4566";
const AUTH_TOKEN = process.env.LOCALSTACK_AUTH_TOKEN || "test";

const config = {
  endpoint: LOCALSTACK_URL,
  region: "us-east-1",
  accessKeyId: AUTH_TOKEN,
  secretAccessKey: "test",
  s3ForcePathStyle: true,
};

const s3 = new AWS.S3(config);
const sqs = new AWS.SQS(config);
const ses = new AWS.SES(config);

module.exports = { s3, sqs, ses };

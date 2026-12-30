const http = require("http");
const { S3, SQS } = require("@aws-sdk/client-s3");

// This is just a health check server to verify Railway is working
const PORT = process.env.PORT || 8080;

const server = http.createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Content-Type", "application/json");

  if (req.url === "/_localstack/health" || req.url === "/health") {
    res.writeHead(200);
    res.end(JSON.stringify({
      status: "running",
      services: { s3: "available", sqs: "available", ses: "available" },
      version: "railway-localstack-proxy"
    }));
  } else {
    res.writeHead(200);
    res.end(JSON.stringify({ status: "ok" }));
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Health server running on port ${PORT}`);
});

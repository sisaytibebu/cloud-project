#!/bin/bash
set -e

# Railway sets $PORT dynamically - LocalStack must listen on it
LISTEN_PORT="${PORT:-4566}"

echo "==> Starting LocalStack on port $LISTEN_PORT"

export GATEWAY_LISTEN="0.0.0.0:${LISTEN_PORT}"
export LOCALSTACK_HOST="cloud-project-production-dc7a2fbf.up.railway.app:443"
export SERVICES="s3,sqs,ses"
export DEFAULT_REGION="us-east-1"
export DEBUG="0"
export PERSISTENCE="0"
export DISABLE_CORS_CHECKS="1"
export DISABLE_CUSTOM_CORS_S3="1"
export EXTRA_CORS_ALLOWED_ORIGINS="*"

# Start LocalStack in background
/usr/local/bin/docker-entrypoint.sh &
LOCALSTACK_PID=$!

echo "==> Waiting for LocalStack to be ready..."
for i in $(seq 1 60); do
  if curl -s "http://localhost:${LISTEN_PORT}/_localstack/health" | grep -q "running\|available\|s3"; then
    echo "==> LocalStack is ready!"
    break
  fi
  echo "    Waiting... attempt $i/60"
  sleep 3
done

echo "==> Creating AWS resources..."

export AWS_ACCESS_KEY_ID=test
export AWS_SECRET_ACCESS_KEY=test
export AWS_DEFAULT_REGION=us-east-1

# Create S3 bucket
aws --endpoint-url="http://localhost:${LISTEN_PORT}" s3 mb s3://cloud-storage-bucket 2>/dev/null || echo "Bucket already exists"

# Set CORS on bucket
aws --endpoint-url="http://localhost:${LISTEN_PORT}" s3api put-bucket-cors \
  --bucket cloud-storage-bucket \
  --cors-configuration '{
    "CORSRules": [{
      "AllowedOrigins": ["*"],
      "AllowedMethods": ["GET","PUT","POST","DELETE","HEAD"],
      "AllowedHeaders": ["*"],
      "ExposeHeaders": ["ETag"]
    }]
  }' 2>/dev/null || echo "CORS already set"

# Create SQS queue
aws --endpoint-url="http://localhost:${LISTEN_PORT}" sqs create-queue \
  --queue-name file-events-queue 2>/dev/null || echo "Queue already exists"

# Verify SES email
aws --endpoint-url="http://localhost:${LISTEN_PORT}" ses verify-email-identity \
  --email-address noreply@cloudfiles.local 2>/dev/null || echo "SES already verified"

echo "==> All AWS resources created successfully!"
echo "==> LocalStack running on port $LISTEN_PORT"

# Keep LocalStack running
wait $LOCALSTACK_PID

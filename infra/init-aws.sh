#!/bin/bash
set -e

echo "==> Initializing LocalStack AWS resources..."

# --- S3 Bucket ---
aws --endpoint-url=http://localhost:4566 s3 mb s3://cloud-storage-bucket --region us-east-1
aws --endpoint-url=http://localhost:4566 s3api put-bucket-cors \
  --bucket cloud-storage-bucket \
  --cors-configuration '{
    "CORSRules": [{
      "AllowedOrigins": ["*"],
      "AllowedMethods": ["GET","PUT","POST","DELETE","HEAD"],
      "AllowedHeaders": ["*"],
      "ExposeHeaders": ["ETag"]
    }]
  }'
echo "S3 bucket created."

# --- SQS Queue ---
aws --endpoint-url=http://localhost:4566 sqs create-queue \
  --queue-name file-events-queue \
  --region us-east-1
echo "SQS queue created."

# --- SES Email Verification ---
aws --endpoint-url=http://localhost:4566 ses verify-email-identity \
  --email-address noreply@cloudfiles.local \
  --region us-east-1
echo "SES email verified."

# --- Package and Deploy Lambda Functions ---
LAMBDA_ROLE="arn:aws:iam::000000000000:role/lambda-role"

deploy_lambda() {
  FUNC_NAME=$1
  HANDLER=$2
  ZIP_PATH="/tmp/${FUNC_NAME}.zip"

  cd /etc/localstack/init/lambdas/${FUNC_NAME}
  zip -r ${ZIP_PATH} .
  aws --endpoint-url=http://localhost:4566 lambda create-function \
    --function-name ${FUNC_NAME} \
    --runtime nodejs18.x \
    --role ${LAMBDA_ROLE} \
    --handler ${HANDLER} \
    --zip-file fileb://${ZIP_PATH} \
    --region us-east-1 \
    --environment "Variables={BUCKET_NAME=cloud-storage-bucket,QUEUE_URL=http://localhost:4566/000000000000/file-events-queue,SES_FROM=noreply@cloudfiles.local}" \
    2>/dev/null || \
  aws --endpoint-url=http://localhost:4566 lambda update-function-code \
    --function-name ${FUNC_NAME} \
    --zip-file fileb://${ZIP_PATH} \
    --region us-east-1
  echo "Lambda '${FUNC_NAME}' deployed."
}

deploy_lambda "upload"      "index.handler"
deploy_lambda "list-files"  "index.handler"
deploy_lambda "download"    "index.handler"
deploy_lambda "delete"      "index.handler"
deploy_lambda "share"       "index.handler"
deploy_lambda "notify"      "index.handler"

# --- API Gateway (HTTP API) ---
API_ID=$(aws --endpoint-url=http://localhost:4566 apigateway create-rest-api \
  --name "cloud-files-api" \
  --region us-east-1 \
  --query 'id' --output text)
echo "API Gateway created: ${API_ID}"

echo "==> LocalStack initialization complete."

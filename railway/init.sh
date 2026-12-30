#!/bin/bash
# Wait for LocalStack to be ready then create resources
echo "Waiting for LocalStack..."
until curl -s http://localhost:4566/_localstack/health | grep -q '"s3": "available"'; do
  sleep 2
done

echo "Creating S3 bucket..."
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

echo "Creating SQS queue..."
aws --endpoint-url=http://localhost:4566 sqs create-queue \
  --queue-name file-events-queue --region us-east-1

echo "Verifying SES email..."
aws --endpoint-url=http://localhost:4566 ses verify-email-identity \
  --email-address noreply@cloudfiles.local --region us-east-1

echo "LocalStack ready!"

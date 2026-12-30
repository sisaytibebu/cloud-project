#!/bin/bash
export GATEWAY_LISTEN="0.0.0.0:${PORT:-8080}"
export LOCALSTACK_HOST="cloud-project-production-dc7a2fbf.up.railway.app:443"
export SERVICES="s3,sqs,ses"
export DEFAULT_REGION="us-east-1"
export DEBUG="1"

echo "Starting LocalStack on port ${PORT:-8080}..."
echo "GATEWAY_LISTEN=$GATEWAY_LISTEN"
echo "LOCALSTACK_HOST=$LOCALSTACK_HOST"

exec docker-entrypoint.sh

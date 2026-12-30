FROM localstack/localstack:latest

# Railway provides $PORT env variable (usually 8080)
# LocalStack by default listens on 4566
# We tell it to listen on whatever Railway assigns via PORT

ENV SERVICES=s3,sqs,ses
ENV DEFAULT_REGION=us-east-1
ENV DEBUG=1
ENV PERSISTENCE=0

# Use Railway's PORT or default to 8080
ENV LOCALSTACK_PORT=${PORT:-8080}
ENV GATEWAY_LISTEN=0.0.0.0:${PORT:-8080}
ENV LOCALSTACK_HOST=cloud-project-production-dc7a2fbf.up.railway.app:443

EXPOSE ${PORT:-8080}

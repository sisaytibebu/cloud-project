FROM localstack/localstack:3.0.0

ENV SERVICES=s3,sqs,ses
ENV DEFAULT_REGION=us-east-1
ENV DEBUG=1
ENV PERSISTENCE=0
ENV LOCALSTACK_PORT=8080
ENV GATEWAY_LISTEN=0.0.0.0:8080
ENV LOCALSTACK_HOST=cloud-project-production-dc7a2fbf.up.railway.app:443

EXPOSE 8080

HEALTHCHECK --interval=10s --timeout=5s --retries=5 \
  CMD curl -f http://localhost:8080/_localstack/health || exit 1

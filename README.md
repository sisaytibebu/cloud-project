# Cloud-Based File Storage & Sharing System

A full-stack serverless web app for uploading, managing, and sharing files — built with React, AWS Lambda, S3, SQS, and SES, running locally via Docker + LocalStack.

---

## Architecture

```
React Frontend
     │
     ▼
AWS Lambda Functions (via LocalStack)
  ├── upload      → S3 pre-signed URL + SQS message
  ├── list-files  → S3 object listing
  ├── download    → S3 pre-signed download URL
  ├── delete      → S3 object deletion
  ├── share       → S3 pre-signed share URL + SQS message
  └── notify      ← SQS consumer → SES email
     │
     ▼
Amazon S3 (LocalStack) — file storage
Amazon SQS (LocalStack) — event queue
Amazon SES (LocalStack) — email notifications
```

---

## Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop/)
- [Node.js 18+](https://nodejs.org/)
- [AWS CLI](https://aws.amazon.com/cli/) (for manual testing)

---

## Quick Start

### 1. Clone and configure
```bash
cp .env.example .env
```

### 2. Start all services with Docker Compose
```bash
docker-compose up --build
```
This starts LocalStack (with S3, Lambda, SQS, SES) and the React frontend.

### 3. Open the app
Navigate to: http://localhost:3000

---

## Features

| Feature | Description |
|---|---|
| **Upload** | Drag & drop files; generates S3 pre-signed PUT URL |
| **My Files** | Browse all uploaded files with search |
| **Download** | Generate a time-limited download link |
| **Share** | Generate a shareable link + email it to a recipient |
| **Delete** | Remove files from S3 |
| **Email Notify** | SES emails on upload and share events (via SQS) |

---

## Project Structure

```
cloud-project/
├── docker-compose.yml
├── .env.example
├── frontend/              # React app
│   ├── src/
│   │   ├── components/    # Navbar, FileCard
│   │   ├── pages/         # UploadPage, FilesPage
│   │   └── services/      # API calls to Lambda
│   └── Dockerfile
├── backend/
│   └── lambdas/
│       ├── upload/        # Pre-signed upload URL + SQS
│       ├── list-files/    # List S3 objects
│       ├── download/      # Pre-signed download URL
│       ├── delete/        # Delete S3 object
│       ├── share/         # Pre-signed share URL + SQS
│       └── notify/        # SQS consumer → SES email
└── infra/
    └── init-aws.sh        # LocalStack bootstrap script
```

---

## Manual Testing with AWS CLI

```bash
# List files in bucket
aws --endpoint-url=http://localhost:4566 s3 ls s3://cloud-storage-bucket/uploads/

# Check SQS queue
aws --endpoint-url=http://localhost:4566 sqs get-queue-attributes \
  --queue-url http://localhost:4566/000000000000/file-events-queue \
  --attribute-names All

# Check SES sent emails (LocalStack stores them)
aws --endpoint-url=http://localhost:4566 ses list-identities
```

# Deploy Backend on Cloud Run

This guide deploys only the backend service to Google Cloud Run.
It does not move your database or change your backend stack.

## Current Architecture (kept as-is)

- Backend: Node.js + Express (this repository, `backend/`)
- Database: Supabase PostgreSQL
- Frontend: unchanged

## Prerequisites

- `gcloud` CLI installed and authenticated
- Docker is not required locally (Cloud Build handles the image build)
- Billing enabled on your Google Cloud project

## 1) Configure gcloud project

```bash
gcloud config set project <PROJECT_ID>
```

## 2) One-command deploy (PowerShell)

From `backend/` run:

```powershell
./scripts/deploy-cloud-run.ps1 -Region us-central1 -Service habitat-backend
```

What this script does:

1. Enables required APIs (`run`, `cloudbuild`, `artifactregistry`)
2. Creates Artifact Registry repo if it does not exist
3. Builds and pushes Docker image using `backend/Dockerfile`
4. Deploys to Cloud Run with sensible defaults for free-tier migration

## 3) Configure backend environment variables

Create values based on `backend/.env.cloudrun.example`, then run:

```bash
gcloud run services update habitat-backend \
  --region us-central1 \
  --set-env-vars NODE_ENV=production,DATABASE_URL=...,DIRECT_URL=...,JWT_SECRET=...,ALLOWED_ORIGINS=https://tu-frontend.com,GOOGLE_CLIENT_ID=...,GOOGLE_CLIENT_SECRET=...,RESEND_KEY=...,RESEND_FROM="Habitat <noreply@tu-dominio.com>"
```

Minimum required for API + DB:

- `DATABASE_URL`
- `DIRECT_URL`
- `JWT_SECRET`
- `ALLOWED_ORIGINS`

## 4) Verify deployment

```bash
gcloud run services describe habitat-backend --region us-central1 --format="value(status.url)"
```

Then test:

- `GET <SERVICE_URL>/health`
- Login endpoint: `POST <SERVICE_URL>/api/auth/login`

## 5) Update frontend API URL

Point frontend API to Cloud Run:

- File: `frontend/src/environments/environment.ts`
- Set `CONNECTIOS[0].API` to `<SERVICE_URL>/api`

## Performance defaults used

- `min-instances=1` (reduces cold starts)
- `max-instances=5`
- `concurrency=40`
- `cpu=1`
- `memory=512Mi`

You can change these in `backend/scripts/deploy-cloud-run.ps1` parameters or in Cloud Run console.

## Socket.IO note

Cloud Run supports WebSockets, but if multiple instances are active,
real-time events may require a shared adapter (for example Redis) to broadcast consistently.

If you want predictable behavior first, start with:

- `-MinInstances 1`
- `-MaxInstances 1`

Then scale after validating real-time behavior.

## Optional CI/CD with Cloud Build

This repo includes `backend/cloudbuild.yaml`.
From `backend/`, trigger deploy with:

```bash
gcloud builds submit --config cloudbuild.yaml
```

Override defaults when needed:

```bash
gcloud builds submit --config cloudbuild.yaml \
  --substitutions=_REGION=us-central1,_SERVICE=habitat-backend,_REPOSITORY=habitat-repo,_MIN_INSTANCES=1,_MAX_INSTANCES=3,_CONCURRENCY=40,_CPU=1,_MEMORY=512Mi
```

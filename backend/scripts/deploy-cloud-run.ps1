param(
  [string]$Region = "us-central1",
  [string]$Repository = "habitat-repo",
  [string]$Service = "habitat-backend",
  [string]$ImageTag = "latest",
  [int]$MinInstances = 1,
  [int]$MaxInstances = 5,
  [int]$Concurrency = 40,
  [string]$Cpu = "1",
  [string]$Memory = "512Mi"
)

$ErrorActionPreference = "Stop"

$projectId = (gcloud config get-value project 2>$null).Trim()
if (-not $projectId -or $projectId -eq "(unset)") {
  throw "No project configured. Run: gcloud config set project <PROJECT_ID>"
}

Write-Host "Using project: $projectId"
Write-Host "Using region:  $Region"

gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com | Out-Null

try {
  gcloud artifacts repositories describe $Repository --location $Region | Out-Null
  Write-Host "Artifact Registry repository exists: $Repository"
}
catch {
  Write-Host "Creating Artifact Registry repository: $Repository"
  gcloud artifacts repositories create $Repository --repository-format docker --location $Region --description "Habitat backend images" | Out-Null
}

$image = "$Region-docker.pkg.dev/$projectId/$Repository/$Service`:$ImageTag"
Write-Host "Building image: $image"
gcloud builds submit --tag $image .

Write-Host "Deploying service: $Service"
gcloud run deploy $Service `
  --image $image `
  --region $Region `
  --platform managed `
  --allow-unauthenticated `
  --port 8080 `
  --cpu $Cpu `
  --memory $Memory `
  --concurrency $Concurrency `
  --min-instances $MinInstances `
  --max-instances $MaxInstances

Write-Host "Done. Next step: configure environment variables with:"
Write-Host "gcloud run services update $Service --region $Region --set-env-vars NODE_ENV=production,DATABASE_URL=...,DIRECT_URL=...,JWT_SECRET=...,ALLOWED_ORIGINS=..."

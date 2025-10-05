# Deployment script for Hugging Face Spaces (PowerShell version)
# This script helps prepare the repository for deployment

Write-Host "🚀 Preparing Hypernasality Assessment System for Hugging Face Spaces deployment..." -ForegroundColor Green

# Check if required files exist
Write-Host "📋 Checking required files..." -ForegroundColor Yellow

$requiredFiles = @("Dockerfile", "requirements.txt", "app.py", "README_HF.md")
$allFilesExist = $true

foreach ($file in $requiredFiles) {
    if (Test-Path $file) {
        Write-Host "✅ $file found" -ForegroundColor Green
    } else {
        Write-Host "❌ $file not found!" -ForegroundColor Red
        $allFilesExist = $false
    }
}

if (-not $allFilesExist) {
    Write-Host "❌ Some required files are missing. Please ensure all files are present." -ForegroundColor Red
    exit 1
}

Write-Host "✅ All required files found!" -ForegroundColor Green

# Build frontend locally to test
Write-Host "🔨 Testing frontend build..." -ForegroundColor Yellow
if (Get-Command npm -ErrorAction SilentlyContinue) {
    npm install
    npm run build
    Write-Host "✅ Frontend build successful!" -ForegroundColor Green
} else {
    Write-Host "⚠️  npm not found. Skipping frontend build test." -ForegroundColor Yellow
}

# Test Docker build locally (optional)
$testDocker = Read-Host "🐳 Do you want to test Docker build locally? (y/n)"
if ($testDocker -eq 'y' -or $testDocker -eq 'Y') {
    Write-Host "🔨 Building Docker image..." -ForegroundColor Yellow
    docker build -t hypernasality-app .
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Docker build successful!" -ForegroundColor Green
        $runContainer = Read-Host "🚀 Do you want to test run the container? (y/n)"
        if ($runContainer -eq 'y' -or $runContainer -eq 'Y') {
            Write-Host "🏃 Running container on port 7860..." -ForegroundColor Yellow
            docker run -p 7860:7860 hypernasality-app
        }
    } else {
        Write-Host "❌ Docker build failed!" -ForegroundColor Red
        exit 1
    }
}

Write-Host ""
Write-Host "🎉 Deployment preparation complete!" -ForegroundColor Green
Write-Host ""
Write-Host "📋 Next steps for Hugging Face Spaces deployment:" -ForegroundColor Cyan
Write-Host "1. Go to https://huggingface.co/spaces" -ForegroundColor White
Write-Host "2. Click 'Create new Space'" -ForegroundColor White
Write-Host "3. Choose 'Docker' as the SDK" -ForegroundColor White
Write-Host "4. Upload or push your code to the space" -ForegroundColor White
Write-Host "5. The space will automatically build and deploy using the Dockerfile" -ForegroundColor White
Write-Host ""
Write-Host "📝 Important files for deployment:" -ForegroundColor Cyan
Write-Host "  - Dockerfile (main deployment configuration)" -ForegroundColor White
Write-Host "  - requirements.txt (Python dependencies)" -ForegroundColor White
Write-Host "  - app.py (main application entry point)" -ForegroundColor White
Write-Host "  - README_HF.md (space documentation)" -ForegroundColor White
Write-Host ""
Write-Host "🔗 Your app will be available at: https://huggingface.co/spaces/YOUR_USERNAME/YOUR_SPACE_NAME" -ForegroundColor Cyan

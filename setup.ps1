# Automated Setup Script for Windows
# This script will set up the complete development environment

Write-Host "🚀 Starting Hypernasality Assessment System Setup..." -ForegroundColor Green
Write-Host "=================================================" -ForegroundColor Green

# Check prerequisites
Write-Host "`n📋 Checking prerequisites..." -ForegroundColor Yellow

# Check Node.js
try {
    $nodeVersion = node --version
    Write-Host "✅ Node.js found: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ Node.js not found. Please install Node.js from https://nodejs.org/" -ForegroundColor Red
    exit 1
}

# Check Python
try {
    $pythonVersion = python --version
    Write-Host "✅ Python found: $pythonVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ Python not found. Please install Python from https://python.org/" -ForegroundColor Red
    exit 1
}

# Check npm
try {
    $npmVersion = npm --version
    Write-Host "✅ npm found: $npmVersion" -ForegroundColor Green
} catch {
    Write-Host "❌ npm not found. Please ensure Node.js is properly installed." -ForegroundColor Red
    exit 1
}

Write-Host "`n🔧 Setting up Frontend..." -ForegroundColor Yellow
Write-Host "Installing Node.js dependencies (this may take a few minutes)..." -ForegroundColor Cyan

# Install frontend dependencies
npm install
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Failed to install frontend dependencies" -ForegroundColor Red
    exit 1
}
Write-Host "✅ Frontend dependencies installed successfully" -ForegroundColor Green

Write-Host "`n🐍 Setting up Backend..." -ForegroundColor Yellow

# Navigate to backend directory
Set-Location -Path "backend"

# Create virtual environment
Write-Host "Creating Python virtual environment..." -ForegroundColor Cyan
python -m venv venv
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Failed to create virtual environment" -ForegroundColor Red
    exit 1
}

# Activate virtual environment and install dependencies
Write-Host "Installing Python dependencies (this may take several minutes)..." -ForegroundColor Cyan
& ".\venv\Scripts\Activate.ps1"
pip install --upgrade pip
pip install -r requirements.txt
if ($LASTEXITCODE -ne 0) {
    Write-Host "❌ Failed to install Python dependencies" -ForegroundColor Red
    exit 1
}

Write-Host "✅ Backend dependencies installed successfully" -ForegroundColor Green

# Go back to root directory
Set-Location -Path ".."

Write-Host "`n⚙️ Creating environment files..." -ForegroundColor Yellow

# Create frontend .env file
$frontendEnv = @"
VITE_API_URL=http://localhost:5000
"@
$frontendEnv | Out-File -FilePath ".env" -Encoding utf8
Write-Host "✅ Frontend .env file created" -ForegroundColor Green

# Create backend .env file
$backendEnv = @"
FLASK_ENV=development
FLASK_DEBUG=true
MONGODB_URI=mongodb://localhost:27017/hypernasality_db
SECRET_KEY=dev-secret-key-change-in-production
UPLOAD_FOLDER=./uploads
MAX_CONTENT_LENGTH=16777216
"@
$backendEnv | Out-File -FilePath "backend\.env" -Encoding utf8
Write-Host "✅ Backend .env file created" -ForegroundColor Green

# Create uploads directory
if (!(Test-Path "backend\uploads")) {
    New-Item -ItemType Directory -Path "backend\uploads"
    Write-Host "✅ Uploads directory created" -ForegroundColor Green
}

Write-Host "`n🎉 Setup completed successfully!" -ForegroundColor Green
Write-Host "=================================================" -ForegroundColor Green

Write-Host "`n📝 Next Steps:" -ForegroundColor Yellow
Write-Host "1. Ensure MongoDB is installed and running" -ForegroundColor White
Write-Host "2. Start the backend server:" -ForegroundColor White
Write-Host "   cd backend" -ForegroundColor Cyan
Write-Host "   .\venv\Scripts\Activate.ps1" -ForegroundColor Cyan
Write-Host "   python app.py" -ForegroundColor Cyan
Write-Host "3. In a new terminal, start the frontend:" -ForegroundColor White
Write-Host "   npm run dev" -ForegroundColor Cyan
Write-Host "4. Open http://localhost:5173 in your browser" -ForegroundColor White

Write-Host "`n📖 For detailed instructions, see SETUP_GUIDE.md" -ForegroundColor Yellow
Write-Host "`n🚨 Note: You'll need MongoDB installed and running for the database functionality" -ForegroundColor Red

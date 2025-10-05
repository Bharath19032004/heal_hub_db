# Quick Local Development Server (Without Docker)
# This runs the application directly on your local machine for faster development

Write-Host "🚀 Starting Local Development Server (Non-Docker)" -ForegroundColor Green
Write-Host ""

# Check if Node.js is available
if (Get-Command npm -ErrorAction SilentlyContinue) {
    Write-Host "📦 Installing frontend dependencies..." -ForegroundColor Yellow
    npm install
    
    Write-Host "🔨 Building frontend..." -ForegroundColor Yellow
    npm run build
    
    if ($LASTEXITCODE -eq 0) {
        Write-Host "✅ Frontend build successful!" -ForegroundColor Green
        
        # Copy frontend build to backend static folder
        if (Test-Path "backend/static") {
            Remove-Item -Recurse -Force "backend/static"
        }
        Copy-Item -Recurse "dist" "backend/static"
        Write-Host "📁 Frontend copied to backend/static" -ForegroundColor Green
    } else {
        Write-Host "❌ Frontend build failed!" -ForegroundColor Red
        exit 1
    }
} else {
    Write-Host "⚠️  npm not found. Skipping frontend build." -ForegroundColor Yellow
    Write-Host "   Make sure Node.js is installed: https://nodejs.org/" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "🐍 Starting Python backend..." -ForegroundColor Yellow

# Check if Python is available
if (Get-Command python -ErrorAction SilentlyContinue) {
    # Set environment variables
    $env:PYTHONPATH = (Get-Location).Path
    $env:PORT = "7860"
    $env:HOST = "0.0.0.0"
    
    Write-Host "📋 Environment:" -ForegroundColor Cyan
    Write-Host "   PYTHONPATH: $env:PYTHONPATH" -ForegroundColor White
    Write-Host "   PORT: $env:PORT" -ForegroundColor White
    Write-Host "   HOST: $env:HOST" -ForegroundColor White
    Write-Host ""
    
    Write-Host "🌐 Your app will be available at: http://localhost:7860" -ForegroundColor Green
    Write-Host "📋 Press Ctrl+C to stop the server" -ForegroundColor Yellow
    Write-Host ""
    
    # Start the Python server
    python app.py
} else {
    Write-Host "❌ Python not found!" -ForegroundColor Red
    Write-Host "   Please install Python: https://python.org/" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "📝 Alternative: Use Docker instead" -ForegroundColor Cyan
    Write-Host "   .\docker-local.ps1" -ForegroundColor White
}

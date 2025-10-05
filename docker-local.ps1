# Local Docker Development Scripts
# These scripts help you run the application locally with Docker

# Build the Docker image
Write-Host "🐳 Building Docker image..." -ForegroundColor Yellow
docker build -t hypernasality-app .

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Docker image built successfully!" -ForegroundColor Green
    
    # Ask if user wants to run the container
    $runNow = Read-Host "🚀 Do you want to run the container now? (y/n)"
    if ($runNow -eq 'y' -or $runNow -eq 'Y') {
        Write-Host "🏃 Starting container on http://localhost:7860..." -ForegroundColor Green
        Write-Host "📋 Press Ctrl+C to stop the container" -ForegroundColor Yellow
        Write-Host ""
        
        # Run the container with port mapping
        docker run --rm -p 7860:7860 --name hypernasality-local hypernasality-app
    } else {
        Write-Host ""
        Write-Host "📝 To run the container later, use:" -ForegroundColor Cyan
        Write-Host "   docker run --rm -p 7860:7860 --name hypernasality-local hypernasality-app" -ForegroundColor White
        Write-Host ""
        Write-Host "📝 Other useful commands:" -ForegroundColor Cyan
        Write-Host "   docker stop hypernasality-local   # Stop the container" -ForegroundColor White
        Write-Host "   docker images                      # List Docker images" -ForegroundColor White
        Write-Host "   docker ps                          # List running containers" -ForegroundColor White
    }
} else {
    Write-Host "❌ Docker build failed!" -ForegroundColor Red
    Write-Host "📋 Please check the error messages above." -ForegroundColor Yellow
}

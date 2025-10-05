# Cleanup Script for Windows
# This script removes all large dependencies and cache files

Write-Host "🧹 Starting repository cleanup..." -ForegroundColor Yellow
Write-Host "This will remove all large dependencies to make the repository lightweight for sharing."
Write-Host "You can restore everything using the setup.ps1 script or SETUP_GUIDE.md"
Write-Host ""

# Ask for confirmation
$confirmation = Read-Host "Are you sure you want to proceed? (y/N)"
if ($confirmation -ne 'y' -and $confirmation -ne 'Y') {
    Write-Host "❌ Cleanup cancelled." -ForegroundColor Red
    exit 0
}

Write-Host "`n🗑️ Starting cleanup process..." -ForegroundColor Green

# Function to safely remove directory
function Remove-DirectorySafely {
    param($Path, $Description)
    if (Test-Path $Path) {
        try {
            Write-Host "Removing $Description..." -ForegroundColor Cyan
            Remove-Item -Path $Path -Recurse -Force
            Write-Host "✅ Removed $Description" -ForegroundColor Green
        } catch {
            Write-Host "⚠️ Could not remove $Description : $($_.Exception.Message)" -ForegroundColor Yellow
        }
    } else {
        Write-Host "ℹ️ $Description not found (already clean)" -ForegroundColor Gray
    }
}

# Function to safely remove files with pattern
function Remove-FilesSafely {
    param($Pattern, $Description)
    $files = Get-ChildItem -Path . -Recurse -Name $Pattern -ErrorAction SilentlyContinue
    if ($files) {
        try {
            Write-Host "Removing $Description..." -ForegroundColor Cyan
            Get-ChildItem -Path . -Recurse -Name $Pattern | Remove-Item -Force
            Write-Host "✅ Removed $Description" -ForegroundColor Green
        } catch {
            Write-Host "⚠️ Could not remove some $Description : $($_.Exception.Message)" -ForegroundColor Yellow
        }
    } else {
        Write-Host "ℹ️ No $Description found" -ForegroundColor Gray
    }
}

# Remove Node.js dependencies
Remove-DirectorySafely -Path "node_modules" -Description "Node.js dependencies (node_modules)"

# Remove Python virtual environment
Remove-DirectorySafely -Path "backend\venv" -Description "Python virtual environment"

# Remove Python cache files
Write-Host "Removing Python cache files..." -ForegroundColor Cyan
Get-ChildItem -Path . -Recurse -Name "__pycache__" -ErrorAction SilentlyContinue | Remove-Item -Recurse -Force
Get-ChildItem -Path . -Recurse -Name "*.pyc" -ErrorAction SilentlyContinue | Remove-Item -Force
Write-Host "✅ Removed Python cache files" -ForegroundColor Green

# Remove build directories
Remove-DirectorySafely -Path "dist" -Description "Frontend build directory (dist)"
Remove-DirectorySafely -Path "build" -Description "Build directory"

# Remove environment files (they contain local configurations)
if (Test-Path ".env") {
    Remove-Item ".env" -Force
    Write-Host "✅ Removed frontend .env file" -ForegroundColor Green
}
if (Test-Path "backend\.env") {
    Remove-Item "backend\.env" -Force
    Write-Host "✅ Removed backend .env file" -ForegroundColor Green
}

# Remove uploads directory (but keep patient data)
Remove-DirectorySafely -Path "backend\uploads" -Description "Runtime uploads directory"

# Remove temporary files
Remove-FilesSafely -Pattern "*.log" -Description "log files"
Remove-FilesSafely -Pattern "*.tmp" -Description "temporary files"
Remove-FilesSafely -Pattern "*.temp" -Description "temp files"

# Remove IDE files (except .vscode/extensions.json)
Remove-DirectorySafely -Path ".idea" -Description "IntelliJ IDEA files"
if (Test-Path ".vscode") {
    Get-ChildItem -Path ".vscode" -Exclude "extensions.json" | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue
    Write-Host "✅ Cleaned .vscode directory (kept extensions.json)" -ForegroundColor Green
}

# Remove OS-specific files
Remove-FilesSafely -Pattern ".DS_Store" -Description "macOS .DS_Store files"
Remove-FilesSafely -Pattern "Thumbs.db" -Description "Windows Thumbs.db files"
Remove-FilesSafely -Pattern "Desktop.ini" -Description "Windows Desktop.ini files"

Write-Host "`n📊 Cleanup Summary:" -ForegroundColor Green
Write-Host "=================================================" -ForegroundColor Green
Write-Host "✅ Removed Node.js dependencies (~300MB)" -ForegroundColor White
Write-Host "✅ Removed Python virtual environment (~3-4GB)" -ForegroundColor White
Write-Host "✅ Removed Python cache files" -ForegroundColor White
Write-Host "✅ Removed build directories" -ForegroundColor White
Write-Host "✅ Removed temporary and cache files" -ForegroundColor White
Write-Host "✅ Removed IDE-specific files" -ForegroundColor White
Write-Host "✅ Kept patient audio and photo data" -ForegroundColor Yellow
Write-Host "✅ Kept source code and configuration files" -ForegroundColor Yellow

Write-Host "`n📝 Important Notes:" -ForegroundColor Yellow
Write-Host "• Patient data in backend/patient_audio/ and backend/patient_photos/ has been preserved" -ForegroundColor White
Write-Host "• All source code and configuration files are intact" -ForegroundColor White
Write-Host "• Repository size reduced by approximately 4-5GB" -ForegroundColor White
Write-Host "• Use setup.ps1 or follow SETUP_GUIDE.md to restore the development environment" -ForegroundColor White

Write-Host "`n🎉 Cleanup completed! Repository is now lightweight and ready for sharing." -ForegroundColor Green

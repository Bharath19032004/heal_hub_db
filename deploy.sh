#!/bin/bash

# Deployment script for Hugging Face Spaces
# This script helps prepare the repository for deployment

echo "🚀 Preparing Hypernasality Assessment System for Hugging Face Spaces deployment..."

# Check if required files exist
echo "📋 Checking required files..."

if [ ! -f "Dockerfile" ]; then
    echo "❌ Dockerfile not found!"
    exit 1
fi

if [ ! -f "requirements.txt" ]; then
    echo "❌ requirements.txt not found!"
    exit 1
fi

if [ ! -f "app.py" ]; then
    echo "❌ app.py not found!"
    exit 1
fi

if [ ! -f "README_HF.md" ]; then
    echo "❌ README_HF.md not found!"
    exit 1
fi

echo "✅ All required files found!"

# Build frontend locally to test
echo "🔨 Testing frontend build..."
if command -v npm &> /dev/null; then
    npm install
    npm run build
    echo "✅ Frontend build successful!"
else
    echo "⚠️  npm not found. Skipping frontend build test."
fi

# Test Docker build locally (optional)
read -p "🐳 Do you want to test Docker build locally? (y/n): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "🔨 Building Docker image..."
    docker build -t hypernasality-app .
    if [ $? -eq 0 ]; then
        echo "✅ Docker build successful!"
        read -p "🚀 Do you want to test run the container? (y/n): " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            echo "🏃 Running container on port 7860..."
            docker run -p 7860:7860 hypernasality-app
        fi
    else
        echo "❌ Docker build failed!"
        exit 1
    fi
fi

echo ""
echo "🎉 Deployment preparation complete!"
echo ""
echo "📋 Next steps for Hugging Face Spaces deployment:"
echo "1. Go to https://huggingface.co/spaces"
echo "2. Click 'Create new Space'"
echo "3. Choose 'Docker' as the SDK"
echo "4. Upload or push your code to the space"
echo "5. The space will automatically build and deploy using the Dockerfile"
echo ""
echo "📝 Important files for deployment:"
echo "  - Dockerfile (main deployment configuration)"
echo "  - requirements.txt (Python dependencies)"
echo "  - app.py (main application entry point)"
echo "  - README_HF.md (space documentation)"
echo ""
echo "🔗 Your app will be available at: https://huggingface.co/spaces/YOUR_USERNAME/YOUR_SPACE_NAME"

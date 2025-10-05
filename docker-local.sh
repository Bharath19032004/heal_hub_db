#!/bin/bash

# Local Docker Development Script (Linux/Mac)
# This script helps you run the application locally with Docker

echo "🐳 Building Docker image..."
docker build -t hypernasality-app .

if [ $? -eq 0 ]; then
    echo "✅ Docker image built successfully!"
    
    # Ask if user wants to run the container
    read -p "🚀 Do you want to run the container now? (y/n): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        echo "🏃 Starting container on http://localhost:7860..."
        echo "📋 Press Ctrl+C to stop the container"
        echo ""
        
        # Run the container with port mapping
        docker run --rm -p 7860:7860 --name hypernasality-local hypernasality-app
    else
        echo ""
        echo "📝 To run the container later, use:"
        echo "   docker run --rm -p 7860:7860 --name hypernasality-local hypernasality-app"
        echo ""
        echo "📝 Other useful commands:"
        echo "   docker stop hypernasality-local   # Stop the container"
        echo "   docker images                      # List Docker images"
        echo "   docker ps                          # List running containers"
    fi
else
    echo "❌ Docker build failed!"
    echo "📋 Please check the error messages above."
fi

# 🐳 Local Docker Development Guide

## Quick Start

### Option 1: Using the Helper Script (Recommended)
```powershell
# On Windows
.\docker-local.ps1

# On Linux/Mac
./docker-local.sh
```

### Option 2: Using Docker Compose (Easiest)
```bash
# Start the application
docker-compose up --build

# Run in background
docker-compose up -d --build

# Stop the application
docker-compose down
```

### Option 3: Manual Docker Commands
```bash
# Build the image
docker build -t hypernasality-app .

# Run the container
docker run --rm -p 7860:7860 --name hypernasality-local hypernasality-app

# Run in background
docker run -d -p 7860:7860 --name hypernasality-local hypernasality-app
```

## 🌐 Access Your Application

Once running, access your application at:
- **Frontend**: http://localhost:7860
- **API Health Check**: http://localhost:7860/health
- **Backend API**: http://localhost:7860/api/*

## 🔧 Development Commands

### Container Management
```bash
# View running containers
docker ps

# Stop the container
docker stop hypernasality-local

# Remove the container
docker rm hypernasality-local

# View logs
docker logs hypernasality-local

# Follow logs in real-time
docker logs -f hypernasality-local
```

### Image Management
```bash
# List images
docker images

# Remove the image
docker rmi hypernasality-app

# Rebuild without cache
docker build --no-cache -t hypernasality-app .
```

### Debugging
```bash
# Access container shell
docker exec -it hypernasality-local /bin/bash

# Run container with shell access
docker run -it --rm -p 7860:7860 hypernasality-app /bin/bash
```

## 📁 File Structure in Container

```
/app/
├── backend/                 # Python Flask backend
│   ├── static/             # Built frontend files
│   ├── patient_audio/      # Audio uploads
│   ├── patient_photos/     # Photo uploads
│   └── app_ml.py          # Main backend application
├── app.py                  # Main entry point
└── requirements.txt        # Python dependencies
```

## 🔄 Development Workflow

1. **Make changes** to your source code
2. **Rebuild** the Docker image:
   ```bash
   docker build -t hypernasality-app .
   ```
3. **Restart** the container:
   ```bash
   docker stop hypernasality-local
   docker run --rm -p 7860:7860 --name hypernasality-local hypernasality-app
   ```

## 💾 Data Persistence

### Option 1: Volume Mounts (Recommended for Development)
```bash
docker run --rm -p 7860:7860 \
  -v $(pwd)/backend/patient_audio:/app/backend/patient_audio \
  -v $(pwd)/backend/patient_photos:/app/backend/patient_photos \
  --name hypernasality-local hypernasality-app
```

### Option 2: Using Docker Compose with Volumes
Uncomment the volume mounts in `docker-compose.yml`:
```yaml
volumes:
  - ./backend/patient_audio:/app/backend/patient_audio
  - ./backend/patient_photos:/app/backend/patient_photos
```

## 🗄️ Database Options

### Option 1: In-Memory (Default)
- No additional setup required
- Data is lost when container stops

### Option 2: MongoDB (Full Setup)
Uncomment the MongoDB service in `docker-compose.yml`:
```bash
docker-compose up --build
```

This will start:
- Your app on port 7860
- MongoDB on port 27017

## 🚨 Troubleshooting

### Build Issues
```bash
# Clear Docker cache
docker system prune -a

# Check Docker daemon
docker version

# View build logs
docker build -t hypernasality-app . 2>&1 | tee build.log
```

### Runtime Issues
```bash
# Check container logs
docker logs hypernasality-local

# Check if ports are available
netstat -an | findstr :7860  # Windows
lsof -i :7860                # Linux/Mac

# Test container health
curl http://localhost:7860/health
```

### Frontend Not Loading
1. Ensure `npm run build` completed successfully
2. Check that `dist/` folder contains built files
3. Verify frontend files are copied to container

### Backend API Issues
1. Check `/api/health` endpoint
2. Verify Python dependencies installed
3. Check ML model files are present

## 🔍 Monitoring

### Real-time Logs
```bash
# Follow all logs
docker logs -f hypernasality-local

# Filter for errors
docker logs hypernasality-local 2>&1 | grep -i error
```

### Container Stats
```bash
# Resource usage
docker stats hypernasality-local

# Container details
docker inspect hypernasality-local
```

## 🚀 Production vs Development

### Development Mode
- Use volume mounts for live code updates
- Enable debug logging
- Use `--rm` flag for easy cleanup

### Production Testing
- Build without volume mounts
- Test with production environment variables
- Verify SSL/security settings

## 📝 Environment Variables

You can override default settings:
```bash
docker run --rm -p 7860:7860 \
  -e DEBUG=true \
  -e PORT=8000 \
  --name hypernasality-local hypernasality-app
```

Available variables:
- `PORT` (default: 7860)
- `HOST` (default: 0.0.0.0)
- `DEBUG` (default: false)
- `PYTHONPATH` (default: /app)

---

## 🎯 Next Steps

1. **Test Locally**: Ensure everything works before deploying
2. **Deploy to Hugging Face**: Use the same Docker configuration
3. **Monitor Performance**: Check logs and resource usage
4. **Scale if Needed**: Consider upgrading Hugging Face plan

Your local Docker container uses the same configuration as Hugging Face Spaces, ensuring consistent behavior across environments!

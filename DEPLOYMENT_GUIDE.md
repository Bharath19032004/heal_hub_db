# 🚀 Hugging Face Spaces Deployment Guide

## Complete Setup for Hypernasality Assessment System

This guide will help you deploy your Hypernasality Assessment System to Hugging Face Spaces for **free hosting**.

## 📋 Prerequisites

1. **Hugging Face Account**: Create account at [huggingface.co](https://huggingface.co)
2. **Git** (optional): For repository management
3. **All deployment files** (already created for you)

## 🎯 Quick Start

### Option 1: Upload Files Directly

1. **Go to Hugging Face Spaces**:
   - Visit [https://huggingface.co/spaces](https://huggingface.co/spaces)
   - Click "Create new Space"

2. **Configure Space**:
   - **Space name**: `hypernasality-assessment` (or your choice)
   - **License**: MIT
   - **SDK**: Select **Docker** ⚠️ **Important!**
   - **Visibility**: Public (or Private if you have Pro)

3. **Upload Files**:
   Upload these essential files from your project:
   ```
   ✅ Dockerfile
   ✅ requirements.txt
   ✅ app.py
   ✅ README_HF.md (rename to README.md in the space)
   ✅ backend/ (entire folder)
   ✅ dist/ (entire folder - frontend build)
   ✅ package.json
   ```

### Option 2: Git Repository

1. **Create Space with Git**:
   - Create space as above
   - Connect your existing Git repository

2. **Push Required Files**:
   ```bash
   git add .
   git commit -m "Add Hugging Face Spaces deployment configuration"
   git push
   ```

## 🛠️ Key Configuration Files

### 1. Dockerfile
- **Purpose**: Builds the containerized application
- **Features**: Multi-stage build, optimized for Hugging Face Spaces
- **Port**: 7860 (Hugging Face default)

### 2. requirements.txt
- **Purpose**: Python dependencies for the ML backend
- **Includes**: TensorFlow, Flask, librosa, and all ML packages

### 3. app.py
- **Purpose**: Main application entry point
- **Features**: Serves both frontend and backend, API routing with `/api` prefix

### 4. README_HF.md
- **Purpose**: Space documentation and metadata
- **Rename to**: `README.md` when uploading to the space

## 🔧 Build Process

Hugging Face Spaces will automatically:

1. **Build Frontend**: Compiles React/TypeScript application
2. **Install Python Dependencies**: Sets up ML environment with TensorFlow
3. **Copy Assets**: Moves built frontend to serve from Flask
4. **Start Application**: Runs the combined frontend/backend server

## 📱 Application Structure

```
Your Hugging Face Space URL: https://huggingface.co/spaces/USERNAME/SPACE_NAME
├── Frontend (React SPA) - served from root /
├── Backend API - available at /api/*
├── Health Check - /health
└── ML Model - integrated for audio analysis
```

## 🎨 Frontend Features

- **Doctor Portal**: Registration and authentication
- **Patient Management**: Add, edit, view patients
- **Audio Recording**: Record and upload audio samples
- **AI Analysis**: Real-time hypernasality scoring
- **Reports**: Export and view assessment history

## 🤖 Backend Features

- **Flask API**: RESTful endpoints
- **TensorFlow Model**: Audio analysis and scoring
- **File Upload**: Audio and image processing
- **Data Export**: CSV and PDF report generation

## 🔍 Testing Your Deployment

1. **Check Build Logs**: Monitor the deployment in your space
2. **Health Check**: Visit `/health` to verify the app is running
3. **Frontend**: Ensure the React app loads correctly
4. **API**: Test `/api/health` for backend connectivity

## 🚨 Troubleshooting

### Build Fails
- Check that all required files are uploaded
- Verify Dockerfile syntax
- Ensure requirements.txt has correct package versions

### App Won't Start
- Check logs in the Hugging Face Spaces interface
- Verify port 7860 is correctly configured
- Ensure frontend build completed successfully

### API Not Working
- Check that backend files are in the correct `/backend` folder
- Verify ML model files are included
- Test `/api/health` endpoint

## 🔐 Environment Variables

The app uses these default configurations:
- **PORT**: 7860 (Hugging Face standard)
- **HOST**: 0.0.0.0
- **PYTHONPATH**: /app
- **Debug**: False (production mode)

## 🎉 Success!

Once deployed, your app will be available at:
`https://huggingface.co/spaces/YOUR_USERNAME/YOUR_SPACE_NAME`

## 💡 Tips

- **Free Tier**: Basic CPU resources, sufficient for most usage
- **Upgrade**: Consider Hugging Face Pro for better resources
- **Custom Domain**: Available with Pro subscription
- **Analytics**: Monitor usage through Hugging Face dashboard

## 🔄 Updates

To update your deployed app:
1. Make changes to your files
2. Re-upload or push to Git repository
3. Hugging Face will automatically rebuild and deploy

---

**Need Help?** Check the logs in your Hugging Face Space or create an issue in the repository.

# Hypernasality Assessment System - Doctor Portal

## Project Overview

A professional medical tool for hypernasality assessment, built with modern web technologies to help doctors assess and track patient hypernasality scores.

## 🚀 Quick Start Guide

### Prerequisites

- **Python 3.13+**
- **Node.js** (latest LTS version)
- **MongoDB** (running locally on port 27017)
- **Git**

### 1. Initial Setup (First Time Only)

```bash
# Navigate to project directory
cd /path/to/heal-hub-site-main-now

# Create Python virtual environment
python3 -m venv .venv

# Activate virtual environment and install Python dependencies
source .venv/bin/activate
pip install -r requirements.txt

# Install Node.js dependencies
npm install

# Build frontend for production (required for Flask to serve static files)
npm run build

# Copy built files to backend static directory
mkdir -p backend/static && cp -r dist/* backend/static/
```

### 2. Start Backend Server

```bash
# Navigate to project directory
cd /path/to/heal-hub-site-main-now

# Activate virtual environment
source .venv/bin/activate

# Start Flask backend server
python app.py
```

The backend will start on: **http://localhost:7860**

### 3. Start Frontend Development Server (Separate Terminal)

```bash
# Navigate to project directory
cd /path/to/heal-hub-site-main-now

# Start Vite development server
npm run dev
```

The frontend will start on: **http://localhost:8081** (or next available port)

## 🌐 Access URLs

- **Frontend (Development)**: http://localhost:8081
- **Backend API**: http://localhost:7860
- **Frontend (Production via Flask)**: http://localhost:7860
- **API Status**: http://localhost:7860/api/

## 📋 Daily Usage Commands

### Terminal 1 - Backend
```bash
cd /path/to/heal-hub-site-main-now
source .venv/bin/activate
python app.py
```

### Terminal 2 - Frontend
```bash
cd /path/to/heal-hub-site-main-now
npm run dev
```

## 🗄️ Database Information

- **Database Name**: `heal_hub_db`
- **Collections**:
  - `users` - Doctor/user registration data
  - `patients` - Patient information and assessments
- **Connection**: `mongodb://localhost:27017/`

## 🔧 API Endpoints

- `POST /api/register` - User registration
- `POST /api/login` - User login
- `GET /api/patients` - Get patients
- `POST /api/patients` - Add patient
- `GET /api/patients/<id>` - Get patient details
- `PUT /api/patients/<id>` - Update patient
- `DELETE /api/patients/<id>` - Delete patient
- `POST /api/patients/<id>/nasality-score` - Analyze audio for nasality
- `GET /api/patient-photo/<filename>` - Get patient photo
- `POST /api/upload-audio` - Upload and analyze audio
- `POST /api/test-inference` - Test ML inference

## 🛠️ Alternative Setup Methods

### Quick Setup Scripts (If Available)

**For Windows:**
```powershell
.\setup.ps1
```

**For Linux/Mac:**
```bash
chmod +x setup.sh
./setup.sh
```

### Manual Setup

If you prefer manual setup or need more control:

1. **See the complete guide:** [`SETUP_GUIDE.md`](./SETUP_GUIDE.md)
2. **Install dependencies:**
   ```bash
   # Frontend
   npm install
   
   # Backend
   cd backend
   python -m venv venv
   # Windows: venv\Scripts\activate
   # Linux/Mac: source venv/bin/activate
   pip install -r requirements.txt
   ```

### What Was Removed

To make this repository shareable, the following large files/directories were removed:
- `node_modules/` (~300MB) - Frontend dependencies
- `backend/venv/` (~3-4GB) - Python virtual environment
- `__pycache__/` - Python cache files
- Build artifacts and temporary files

**Patient data has been preserved** and remains in the repository.

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click on the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS
- Flask (Backend)
- MongoDB (Database)
- TensorFlow (ML Model)

## Features

- Doctor registration and authentication
- Patient management (add, edit, view)
- Audio recording and upload
- Hypernasality score calculation using AI
- Assessment history and reports
- Real-time dashboard statistics
- Export functionality (CSV, reports)

## How can I deploy this project?

### Hugging Face Spaces Deployment (Recommended for Free Hosting)

This project is configured for easy deployment on Hugging Face Spaces using Docker:

1. **Prepare for deployment**:
   ```bash
   # On Windows
   .\deploy.ps1
   
   # On Linux/Mac
   ./deploy.sh
   ```

2. **Create a new Space**:
   - Go to [Hugging Face Spaces](https://huggingface.co/spaces)
   - Click "Create new Space"
   - Choose "Docker" as the SDK
   - Set space name and visibility

3. **Upload your code**:
   - Upload all files or connect your Git repository
   - Ensure these key files are included:
     - `Dockerfile`
     - `requirements.txt`
     - `app.py`
     - `README_HF.md`

4. **Automatic deployment**:
   - Hugging Face will automatically build and deploy your application
   - The app will be available at `https://huggingface.co/spaces/YOUR_USERNAME/YOUR_SPACE_NAME`

### Other Deployment Options

You can also deploy this project to other hosting platforms:

- **Docker-based platforms**: Railway, Render, Fly.io
- **Cloud platforms**: AWS, Google Cloud Platform, Azure
- **Traditional hosting**: VPS with Docker support

## 🐛 Troubleshooting

### Backend Issues
- Ensure MongoDB is running: `brew services start mongodb-community`
- Check if port 7860 is available
- Verify Python virtual environment is activated

### Frontend Issues
- Check if Node.js dependencies are installed: `npm install`
- Ensure port 8080/8081 is available
- Verify build files are copied to `backend/static/`

### Database Issues
- Verify MongoDB connection: `mongosh --eval "db.adminCommand('ping')"`
- Check database name: `heal_hub_db`
- Ensure collections `users` and `patients` exist

## 🔍 Health Checks

Test if services are running:

```bash
# Backend health check
curl http://localhost:7860/health

# API status
curl http://localhost:7860/api/

# Frontend check
curl http://localhost:8081
```

## 📝 Development Notes

- The application uses Flask to serve both API endpoints and static frontend files
- Frontend is built with React + TypeScript + Vite
- Backend uses Flask + MongoDB + TensorFlow for ML inference
- CORS is enabled for cross-origin requests
- JWT tokens are used for authentication

## 🚨 Important Notes

- Always activate the virtual environment before running the backend
- MongoDB must be running before starting the backend
- Frontend development server runs on a different port than production
- Built frontend files are served by Flask in production mode
# nasalityBR0707

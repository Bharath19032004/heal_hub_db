# Hypernasality Assessment System - Setup Guide

A medical application for hypernasality assessment with React frontend and Flask backend.

## 🚀 Quick Start

### Prerequisites

- **Python 3.13+**
- **Node.js** (latest LTS version)
- **MongoDB** (running locally on port 27017)
- **Git**

### 1. Initial Setup (First Time Only)

```bash
# Navigate to project directory
cd /Users/medasanibharathreddy/Downloads/heal-hub-site-main-now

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
cd /Users/medasanibharathreddy/Downloads/heal-hub-site-main-now

# Activate virtual environment
source .venv/bin/activate

# Start Flask backend server
python app.py
```

The backend will start on: **http://localhost:7860**

### 3. Start Frontend Development Server (Separate Terminal)

```bash
# Navigate to project directory
cd /Users/medasanibharathreddy/Downloads/heal-hub-site-main-now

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
cd /Users/medasanibharathreddy/Downloads/heal-hub-site-main-now
source .venv/bin/activate
python app.py
```

### Terminal 2 - Frontend
```bash
cd /Users/medasanibharathreddy/Downloads/heal-hub-site-main-now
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

## 🛠️ Environment Configuration

The project includes a `.env.template` file. To use custom environment variables:

```bash
# Copy template to create .env file
cp .env.template .env
# Edit .env file with your custom settings
```

## 📁 Project Structure

```
heal-hub-site-main-now/
├── app.py                 # Main Flask application
├── backend/
│   ├── app_ml.py         # Backend API routes
│   ├── requirements.txt  # Python dependencies
│   ├── static/           # Built frontend files
│   └── patient_audio/    # Audio files storage
├── src/                  # React frontend source
├── dist/                 # Built frontend files
├── package.json          # Node.js dependencies
└── requirements.txt      # Python dependencies (root)
```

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

## 📞 Support

If you encounter issues:
1. Check that all prerequisites are installed
2. Verify MongoDB is running
3. Ensure all dependencies are installed
4. Check the terminal logs for error messages

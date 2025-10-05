# Complete Setup Guide for Hypernasality Assessment System

This guide will help you restore all dependencies and set up the complete development environment after cloning this repository.

## 🚨 Important Note
This repository has been cleaned of all large dependencies and cache files to make it lightweight for sharing. Follow the steps below to restore the complete working environment.

## 📋 Prerequisites

Before starting, ensure you have the following installed:

### Required Software
- **Node.js** (v16 or higher) - [Download here](https://nodejs.org/)
- **Python** (v3.8 or higher) - [Download here](https://python.org/)
- **Git** - [Download here](https://git-scm.com/)
- **MongoDB** (for database) - [Download here](https://www.mongodb.com/try/download/community)

### Verify Installation
```bash
# Check versions
node --version
npm --version
python --version
git --version
mongod --version
```

## 🔧 Quick Setup (Automated)

### For Windows Users:
```powershell
# Run the automated setup script
.\setup.ps1
```

### For Linux/Mac Users:
```bash
# Make script executable and run
chmod +x setup.sh
./setup.sh
```

## 📝 Manual Setup (Step by Step)

If you prefer to set up manually or the automated script fails:

### 1. Frontend Setup (React/TypeScript)

```bash
# Install Node.js dependencies
npm install

# Start development server
npm run dev
```

**What this installs:**
- React 18
- TypeScript
- Vite (build tool)
- Tailwind CSS (styling)
- shadcn/ui (UI components)
- ESLint (code linting)
- Various React libraries for UI components

**Expected size:** ~300MB in `node_modules/`

### 2. Backend Setup (Python/Flask)

```bash
# Navigate to backend directory
cd backend

# Create Python virtual environment
python -m venv venv

# Activate virtual environment
# On Windows:
venv\Scripts\activate
# On Linux/Mac:
source venv/bin/activate

# Install Python dependencies
pip install -r requirements.txt

# Start backend server
python app.py
```

**What this installs:**
- Flask (web framework)
- TensorFlow (ML models)
- NumPy, Pandas (data processing)
- MongoDB drivers
- Audio processing libraries
- Other ML dependencies

**Expected size:** ~3-4GB in `venv/`

### 3. Database Setup (MongoDB)

```bash
# Start MongoDB service
# On Windows (if installed as service):
net start MongoDB

# On Linux:
sudo systemctl start mongod

# On Mac:
brew services start mongodb/brew/mongodb-community

# Create database and collections (optional - app will auto-create)
mongo
> use hypernasality_db
> db.doctors.createIndex({"email": 1}, {"unique": true})
> db.patients.createIndex({"patient_id": 1}, {"unique": true})
> exit
```

### 4. Environment Configuration

Create environment files:

**Frontend (.env):**
```bash
# Create .env file in root directory
echo "VITE_API_URL=http://localhost:5000" > .env
```

**Backend (.env):**
```bash
# Create .env file in backend directory
cd backend
cat > .env << EOF
FLASK_ENV=development
FLASK_DEBUG=true
MONGODB_URI=mongodb://localhost:27017/hypernasality_db
SECRET_KEY=your-secret-key-here
UPLOAD_FOLDER=./uploads
MAX_CONTENT_LENGTH=16777216
EOF
```

## 🧪 Testing the Setup

### 1. Test Frontend
```bash
# In root directory
npm run dev
# Should open http://localhost:5173
```

### 2. Test Backend
```bash
# In backend directory with venv activated
python app.py
# Should start server on http://localhost:5000
```

### 3. Test Full Integration
1. Open frontend at http://localhost:5173
2. Try creating a doctor account
3. Test patient registration
4. Test audio upload functionality

## 📁 Project Structure After Setup

```
heal-hub-site-main/
├── node_modules/           # ~300MB - Frontend dependencies
├── backend/
│   ├── venv/              # ~3-4GB - Python virtual environment
│   ├── __pycache__/       # Python cache files
│   ├── patient_audio/     # Patient audio files (preserved)
│   ├── patient_photos/    # Patient photos (preserved)
│   └── uploads/           # Runtime uploads
├── dist/                  # Build output (after npm run build)
├── .env                   # Environment variables
└── ...
```

## 🔄 Development Workflow

### Daily Development
```bash
# Terminal 1: Start backend
cd backend
venv\Scripts\activate  # or source venv/bin/activate
python app.py

# Terminal 2: Start frontend
npm run dev
```

### Building for Production
```bash
# Build frontend
npm run build

# The built files will be in dist/ directory
```

## 🚨 Troubleshooting

### Common Issues:

**1. Node modules not found**
```bash
rm -rf node_modules
npm install
```

**2. Python dependencies conflict**
```bash
cd backend
rm -rf venv
python -m venv venv
# Activate and reinstall
pip install -r requirements.txt
```

**3. MongoDB connection issues**
- Ensure MongoDB is running
- Check connection string in .env
- Verify firewall settings

**4. Port conflicts**
- Frontend: Change port in vite.config.ts
- Backend: Change port in app.py

### Performance Issues:
- **Frontend slow:** Clear browser cache, restart dev server
- **Backend slow:** Check if TensorFlow is using GPU, reduce model complexity
- **Database slow:** Add indexes, check query performance

## 📦 Dependencies Overview

### Frontend Dependencies (package.json)
- **Core:** React, TypeScript, Vite
- **UI:** Tailwind CSS, shadcn/ui, Lucide icons
- **Utilities:** Date handling, form validation
- **Development:** ESLint, PostCSS

### Backend Dependencies (requirements.txt)
- **Web Framework:** Flask, Flask-CORS
- **ML/AI:** TensorFlow, NumPy, librosa
- **Database:** PyMongo
- **Utilities:** python-dotenv, Werkzeug

## 🔒 Security Notes

- Never commit `.env` files
- Patient data is preserved but should be handled securely
- Use strong secret keys in production
- Implement proper authentication before deployment

## 📞 Support

If you encounter issues:
1. Check this guide thoroughly
2. Verify all prerequisites are installed
3. Check error logs in terminal
4. Ensure all ports are available
5. Review the main README.md for additional context

## 🎯 Next Steps

After successful setup:
1. Review the main README.md for deployment options
2. Check the DEPLOYMENT_GUIDE.md for production deployment
3. Explore the codebase and customize as needed
4. Run tests to ensure everything works correctly

---

**Total Expected Storage:**
- Clean repository: ~50MB
- After full setup: ~4-5GB
- This is normal for a full-stack ML application

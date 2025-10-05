# Hypernasality Assessment System - Doctor Portal

## Project Overview

A professional medical tool for hypernasality assessment, built with modern web technologies to help doctors assess and track patient hypernasality scores.

## 🚨 IMPORTANT: Repository Setup Required

This repository has been cleaned of all large dependencies to make it lightweight for sharing. **You must run the setup process before the application will work.**

### Quick Setup (Recommended)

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

### Local Development

To run the full stack locally:

## Backend Setup

The backend is built with Flask and requires:

1. Python 3.8+
2. MongoDB
3. TensorFlow
4. Required Python packages (see requirements.txt)

To run the backend:

```sh
cd backend
pip install -r requirements.txt
python app.py
```

## Frontend Setup

To run the frontend:

```sh
npm install
npm run dev
```

The application will be available at `http://localhost:8080`
# nasalityBR0707

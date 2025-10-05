#!/bin/bash

# Automated Setup Script for Linux/Mac
# This script will set up the complete development environment

echo "🚀 Starting Hypernasality Assessment System Setup..."
echo "================================================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
WHITE='\033[1;37m'
NC='\033[0m' # No Color

# Check prerequisites
echo -e "\n📋 Checking prerequisites..."

# Check Node.js
if command -v node &> /dev/null; then
    NODE_VERSION=$(node --version)
    echo -e "${GREEN}✅ Node.js found: $NODE_VERSION${NC}"
else
    echo -e "${RED}❌ Node.js not found. Please install Node.js from https://nodejs.org/${NC}"
    exit 1
fi

# Check Python
if command -v python3 &> /dev/null; then
    PYTHON_VERSION=$(python3 --version)
    echo -e "${GREEN}✅ Python found: $PYTHON_VERSION${NC}"
    PYTHON_CMD="python3"
elif command -v python &> /dev/null; then
    PYTHON_VERSION=$(python --version)
    echo -e "${GREEN}✅ Python found: $PYTHON_VERSION${NC}"
    PYTHON_CMD="python"
else
    echo -e "${RED}❌ Python not found. Please install Python from https://python.org/${NC}"
    exit 1
fi

# Check npm
if command -v npm &> /dev/null; then
    NPM_VERSION=$(npm --version)
    echo -e "${GREEN}✅ npm found: $NPM_VERSION${NC}"
else
    echo -e "${RED}❌ npm not found. Please ensure Node.js is properly installed.${NC}"
    exit 1
fi

# Check pip
if command -v pip3 &> /dev/null; then
    PIP_CMD="pip3"
elif command -v pip &> /dev/null; then
    PIP_CMD="pip"
else
    echo -e "${RED}❌ pip not found. Please ensure Python is properly installed.${NC}"
    exit 1
fi

echo -e "\n🔧 Setting up Frontend..."
echo -e "${CYAN}Installing Node.js dependencies (this may take a few minutes)...${NC}"

# Install frontend dependencies
npm install
if [ $? -ne 0 ]; then
    echo -e "${RED}❌ Failed to install frontend dependencies${NC}"
    exit 1
fi
echo -e "${GREEN}✅ Frontend dependencies installed successfully${NC}"

echo -e "\n🐍 Setting up Backend..."

# Navigate to backend directory
cd backend

# Create virtual environment
echo -e "${CYAN}Creating Python virtual environment...${NC}"
$PYTHON_CMD -m venv venv
if [ $? -ne 0 ]; then
    echo -e "${RED}❌ Failed to create virtual environment${NC}"
    exit 1
fi

# Activate virtual environment and install dependencies
echo -e "${CYAN}Installing Python dependencies (this may take several minutes)...${NC}"
source venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
if [ $? -ne 0 ]; then
    echo -e "${RED}❌ Failed to install Python dependencies${NC}"
    exit 1
fi

echo -e "${GREEN}✅ Backend dependencies installed successfully${NC}"

# Go back to root directory
cd ..

echo -e "\n⚙️ Creating environment files..."

# Create frontend .env file
cat > .env << EOF
VITE_API_URL=http://localhost:5000
EOF
echo -e "${GREEN}✅ Frontend .env file created${NC}"

# Create backend .env file
cat > backend/.env << EOF
FLASK_ENV=development
FLASK_DEBUG=true
MONGODB_URI=mongodb://localhost:27017/hypernasality_db
SECRET_KEY=dev-secret-key-change-in-production
UPLOAD_FOLDER=./uploads
MAX_CONTENT_LENGTH=16777216
EOF
echo -e "${GREEN}✅ Backend .env file created${NC}"

# Create uploads directory
if [ ! -d "backend/uploads" ]; then
    mkdir -p backend/uploads
    echo -e "${GREEN}✅ Uploads directory created${NC}"
fi

echo -e "\n🎉 Setup completed successfully!"
echo "================================================="

echo -e "\n📝 Next Steps:"
echo -e "${WHITE}1. Ensure MongoDB is installed and running${NC}"
echo -e "${WHITE}2. Start the backend server:${NC}"
echo -e "${CYAN}   cd backend${NC}"
echo -e "${CYAN}   source venv/bin/activate${NC}"
echo -e "${CYAN}   python app.py${NC}"
echo -e "${WHITE}3. In a new terminal, start the frontend:${NC}"
echo -e "${CYAN}   npm run dev${NC}"
echo -e "${WHITE}4. Open http://localhost:5173 in your browser${NC}"

echo -e "\n📖 For detailed instructions, see SETUP_GUIDE.md"
echo -e "\n🚨 Note: You'll need MongoDB installed and running for the database functionality"

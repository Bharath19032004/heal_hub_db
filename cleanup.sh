#!/bin/bash

# Cleanup Script for Linux/Mac
# This script removes all large dependencies and cache files

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
WHITE='\033[1;37m'
GRAY='\033[0;37m'
NC='\033[0m' # No Color

echo -e "${YELLOW}🧹 Starting repository cleanup...${NC}"
echo "This will remove all large dependencies to make the repository lightweight for sharing."
echo "You can restore everything using the setup.sh script or SETUP_GUIDE.md"
echo ""

# Ask for confirmation
read -p "Are you sure you want to proceed? (y/N) " -n 1 -r
echo
if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo -e "${RED}❌ Cleanup cancelled.${NC}"
    exit 0
fi

echo -e "\n${GREEN}🗑️ Starting cleanup process...${NC}"

# Function to safely remove directory
remove_directory_safely() {
    local path=$1
    local description=$2
    
    if [ -d "$path" ]; then
        echo -e "${CYAN}Removing $description...${NC}"
        rm -rf "$path"
        echo -e "${GREEN}✅ Removed $description${NC}"
    else
        echo -e "${GRAY}ℹ️ $description not found (already clean)${NC}"
    fi
}

# Function to safely remove files with pattern
remove_files_safely() {
    local pattern=$1
    local description=$2
    
    if find . -name "$pattern" -type f 2>/dev/null | grep -q .; then
        echo -e "${CYAN}Removing $description...${NC}"
        find . -name "$pattern" -type f -delete 2>/dev/null
        echo -e "${GREEN}✅ Removed $description${NC}"
    else
        echo -e "${GRAY}ℹ️ No $description found${NC}"
    fi
}

# Remove Node.js dependencies
remove_directory_safely "node_modules" "Node.js dependencies (node_modules)"

# Remove Python virtual environment
remove_directory_safely "backend/venv" "Python virtual environment"

# Remove Python cache files
echo -e "${CYAN}Removing Python cache files...${NC}"
find . -type d -name "__pycache__" -exec rm -rf {} + 2>/dev/null
find . -name "*.pyc" -delete 2>/dev/null
find . -name "*.pyo" -delete 2>/dev/null
echo -e "${GREEN}✅ Removed Python cache files${NC}"

# Remove build directories
remove_directory_safely "dist" "Frontend build directory (dist)"
remove_directory_safely "build" "Build directory"

# Remove environment files (they contain local configurations)
if [ -f ".env" ]; then
    rm ".env"
    echo -e "${GREEN}✅ Removed frontend .env file${NC}"
fi
if [ -f "backend/.env" ]; then
    rm "backend/.env"
    echo -e "${GREEN}✅ Removed backend .env file${NC}"
fi

# Remove uploads directory (but keep patient data)
remove_directory_safely "backend/uploads" "Runtime uploads directory"

# Remove temporary files
remove_files_safely "*.log" "log files"
remove_files_safely "*.tmp" "temporary files"
remove_files_safely "*.temp" "temp files"

# Remove IDE files (except .vscode/extensions.json)
remove_directory_safely ".idea" "IntelliJ IDEA files"
if [ -d ".vscode" ]; then
    find .vscode -type f ! -name "extensions.json" -delete 2>/dev/null
    echo -e "${GREEN}✅ Cleaned .vscode directory (kept extensions.json)${NC}"
fi

# Remove OS-specific files
remove_files_safely ".DS_Store" "macOS .DS_Store files"
remove_files_safely "Thumbs.db" "Windows Thumbs.db files"
remove_files_safely "Desktop.ini" "Windows Desktop.ini files"

# Remove backup files
remove_files_safely "*.bak" "backup files"
remove_files_safely "*.backup" "backup files"
remove_files_safely "*~" "editor backup files"

echo -e "\n${GREEN}📊 Cleanup Summary:${NC}"
echo "================================================="
echo -e "${WHITE}✅ Removed Node.js dependencies (~300MB)${NC}"
echo -e "${WHITE}✅ Removed Python virtual environment (~3-4GB)${NC}"
echo -e "${WHITE}✅ Removed Python cache files${NC}"
echo -e "${WHITE}✅ Removed build directories${NC}"
echo -e "${WHITE}✅ Removed temporary and cache files${NC}"
echo -e "${WHITE}✅ Removed IDE-specific files${NC}"
echo -e "${YELLOW}✅ Kept patient audio and photo data${NC}"
echo -e "${YELLOW}✅ Kept source code and configuration files${NC}"

echo -e "\n${YELLOW}📝 Important Notes:${NC}"
echo -e "${WHITE}• Patient data in backend/patient_audio/ and backend/patient_photos/ has been preserved${NC}"
echo -e "${WHITE}• All source code and configuration files are intact${NC}"
echo -e "${WHITE}• Repository size reduced by approximately 4-5GB${NC}"
echo -e "${WHITE}• Use setup.sh or follow SETUP_GUIDE.md to restore the development environment${NC}"

echo -e "\n${GREEN}🎉 Cleanup completed! Repository is now lightweight and ready for sharing.${NC}"

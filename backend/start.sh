#!/bin/bash
# EcoScan Backend Startup Script

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${BLUE}╔══════════════════════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║          EcoScan Drone AI - Backend Startup                  ║${NC}"
echo -e "${BLUE}╚══════════════════════════════════════════════════════════════╝${NC}"
echo ""

# Check if we're in the backend directory
if [ ! -f "app/main.py" ]; then
    echo -e "${RED}❌ Error: app/main.py not found${NC}"
    echo -e "${RED}   Please run this script from the backend directory${NC}"
    exit 1
fi

# Check if virtual environment exists
if [ ! -d "venv" ]; then
    echo -e "${RED}❌ Error: Virtual environment not found${NC}"
    echo -e "${BLUE}   Creating virtual environment...${NC}"
    python3 -m venv venv
fi

# Activate virtual environment
echo -e "${GREEN}🔧 Activating virtual environment...${NC}"
source venv/bin/activate

# Check if uvicorn is installed
if ! python -c "import uvicorn" 2>/dev/null; then
    echo -e "${RED}❌ Uvicorn not installed${NC}"
    echo -e "${BLUE}   Installing dependencies...${NC}"
    pip install -r requirements.txt
fi

# Check .env file
if [ ! -f ".env" ]; then
    echo -e "${RED}⚠️  Warning: .env file not found${NC}"
    if [ -f "env.example" ]; then
        echo -e "${BLUE}   Copying env.example to .env...${NC}"
        cp env.example .env
        echo -e "${RED}   Please edit .env with your configuration!${NC}"
    fi
fi

# Get port from .env or use default
PORT=${PORT:-5000}
HOST=${HOST:-0.0.0.0}

echo ""
echo -e "${GREEN}✅ Starting server...${NC}"
echo -e "${BLUE}   API Docs: http://localhost:${PORT}/api/docs${NC}"
echo -e "${BLUE}   Health: http://localhost:${PORT}/health${NC}"
echo ""

# Start the server
uvicorn app.main:app --reload --host $HOST --port $PORT


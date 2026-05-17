#!/bin/bash
# Civica Platform - Development Setup and Run Script
# Makes it easy to start the entire development environment

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_step() {
    echo -e "${BLUE}→ $1${NC}"
}

print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠ $1${NC}"
}

print_error() {
    echo -e "${RED}✗ $1${NC}"
}

# Check prerequisites
print_step "Checking prerequisites..."

if ! command -v node &> /dev/null; then
    print_error "Node.js is not installed"
    exit 1
fi
print_success "Node.js $(node --version) found"

if ! command -v python3 &> /dev/null; then
    print_error "Python 3 is not installed"
    exit 1
fi
print_success "Python $(python3 --version) found"

# Create and setup backend
print_step "Setting up backend..."
if [ ! -d "backend/venv" ]; then
    python3 -m venv backend/venv
    print_success "Virtual environment created"
fi

source backend/venv/bin/activate
pip install --upgrade pip
pip install -r backend/requirements.txt
print_success "Backend dependencies installed"

# Setup backend environment
if [ ! -f "backend/.env" ]; then
    cp backend/.env.example backend/.env
    print_warning "Created backend/.env - please configure it"
fi

# Setup frontend
print_step "Setting up frontend..."
if [ ! -d "front_end/node_modules" ]; then
    cd front_end
    npm install
    cd ..
    print_success "Frontend dependencies installed"
else
    print_success "Frontend dependencies already installed"
fi

# Setup frontend environment
if [ ! -f "front_end/.env.development" ]; then
    cat > front_end/.env.development << EOF
VITE_API_URL=http://localhost:8000
VITE_ENVIRONMENT=development
VITE_DEBUG=true
VITE_ENABLE_AUDIO=true
VITE_ENABLE_VIDEO=true
VITE_ENABLE_MAPS=true
EOF
    print_success "Frontend .env.development created"
fi

# Display startup instructions
echo ""
print_step "Setup complete! To start the development environment:"
echo ""
echo "Terminal 1 - Backend:"
echo "  cd backend"
echo "  source venv/bin/activate"
echo "  uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload"
echo ""
echo "Terminal 2 - Frontend:"
echo "  cd front_end"
echo "  npm run dev"
echo ""
echo "Then open:"
echo "  Frontend: http://localhost:3000"
echo "  Backend API: http://localhost:8000/api/health"
echo ""

# Option to auto-start services
read -p "Would you like to start the services now? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    # Start backend in background
    print_step "Starting backend..."
    cd backend
    source venv/bin/activate
    uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload > ../backend.log 2>&1 &
    BACKEND_PID=$!
    echo "Backend started (PID: $BACKEND_PID)"
    cd ..

    # Wait for backend to be ready
    sleep 5

    # Start frontend
    print_step "Starting frontend..."
    cd front_end
    npm run dev > ../frontend.log 2>&1 &
    FRONTEND_PID=$!
    echo "Frontend started (PID: $FRONTEND_PID)"
    cd ..

    print_success "All services started!"
    echo ""
    echo "Logs:"
    echo "  Backend: tail -f backend.log"
    echo "  Frontend: tail -f frontend.log"
    echo ""
    echo "To stop all services, run: kill $BACKEND_PID $FRONTEND_PID"
    echo ""
    
    # Wait for services
    wait
fi

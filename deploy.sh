#!/bin/bash
# Civica Platform - Production Deployment Script
# Builds and deploys the entire application stack

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

print_step() { echo -e "${BLUE}→ $1${NC}"; }
print_success() { echo -e "${GREEN}✓ $1${NC}"; }
print_warning() { echo -e "${YELLOW}⚠ $1${NC}"; }
print_error() { echo -e "${RED}✗ $1${NC}"; }

# Parse command line arguments
COMMAND=${1:-up}
ENVIRONMENT=${2:-production}

case $COMMAND in
    "up")
        print_step "Starting Civica Platform in Docker..."
        
        # Check Docker
        if ! command -v docker &> /dev/null; then
            print_error "Docker is not installed"
            exit 1
        fi
        print_success "Docker found"

        # Check docker-compose
        if ! command -v docker-compose &> /dev/null; then
            print_error "docker-compose is not installed"
            exit 1
        fi
        print_success "docker-compose found"

        # Load environment file
        if [ ! -f ".env" ]; then
            print_warning "Creating .env file from template..."
            cp .env.example .env
            print_warning "Please edit .env with your configuration"
            exit 1
        fi

        # Build and start services
        print_step "Building Docker images..."
        docker-compose build --no-cache

        print_step "Starting services..."
        docker-compose up -d

        print_success "Services started!"
        echo ""
        echo "Services running:"
        docker-compose ps
        echo ""
        echo "Access the application:"
        echo "  Frontend: http://localhost:80"
        echo "  Backend API: http://localhost:8000/api/health"
        echo ""
        echo "View logs:"
        echo "  All: docker-compose logs -f"
        echo "  Backend: docker-compose logs -f backend"
        echo "  Frontend: docker-compose logs -f frontend"
        echo "  Database: docker-compose logs -f postgres"
        ;;

    "down")
        print_step "Stopping services..."
        docker-compose down
        print_success "Services stopped"
        ;;

    "logs")
        SERVICE=${3:-all}
        if [ "$SERVICE" = "all" ]; then
            docker-compose logs -f
        else
            docker-compose logs -f $SERVICE
        fi
        ;;

    "migrate")
        print_step "Running database migrations..."
        docker-compose exec backend alembic upgrade head
        print_success "Migrations completed"
        ;;

    "build")
        print_step "Building production image..."
        docker-compose build --no-cache
        print_success "Build completed"
        ;;

    "push")
        REGISTRY=${2:-docker.io}
        USERNAME=${3:-civica}
        
        print_step "Pushing images to $REGISTRY..."
        
        docker tag civica-backend:latest $REGISTRY/$USERNAME/civica-backend:latest
        docker tag civica-frontend:latest $REGISTRY/$USERNAME/civica-frontend:latest
        
        docker push $REGISTRY/$USERNAME/civica-backend:latest
        docker push $REGISTRY/$USERNAME/civica-frontend:latest
        
        print_success "Images pushed"
        ;;

    "health")
        print_step "Checking health..."
        
        # Backend health
        if curl -s http://localhost:8000/api/health > /dev/null; then
            print_success "Backend is healthy"
        else
            print_error "Backend is not responding"
        fi

        # Frontend health
        if curl -s http://localhost:80 > /dev/null; then
            print_success "Frontend is healthy"
        else
            print_error "Frontend is not responding"
        fi

        # Database health
        if docker-compose exec postgres pg_isready -U civica > /dev/null 2>&1; then
            print_success "Database is healthy"
        else
            print_error "Database is not responding"
        fi
        ;;

    "backup")
        BACKUP_DIR="./backups/$(date +%Y%m%d_%H%M%S)"
        mkdir -p $BACKUP_DIR
        
        print_step "Backing up database..."
        docker-compose exec -T postgres pg_dump -U civica civica > $BACKUP_DIR/database.sql
        print_success "Database backed up to $BACKUP_DIR/database.sql"
        
        print_step "Backing up uploads..."
        cp -r uploads $BACKUP_DIR/ 2>/dev/null || echo "No uploads directory"
        print_success "Backup completed"
        ;;

    "restore")
        BACKUP_FILE=${2:-./backups/latest/database.sql}
        
        if [ ! -f "$BACKUP_FILE" ]; then
            print_error "Backup file not found: $BACKUP_FILE"
            exit 1
        fi

        print_warning "This will overwrite the current database!"
        read -p "Continue? (y/n) " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            print_step "Restoring database..."
            docker-compose exec -T postgres psql -U civica civica < $BACKUP_FILE
            print_success "Database restored"
        else
            print_warning "Restore cancelled"
        fi
        ;;

    "clean")
        print_warning "This will remove all containers, volumes, and data!"
        read -p "Continue? (y/n) " -n 1 -r
        echo
        if [[ $REPLY =~ ^[Yy]$ ]]; then
            print_step "Removing services..."
            docker-compose down -v
            print_success "Cleanup completed"
        else
            print_warning "Cleanup cancelled"
        fi
        ;;

    *)
        echo "Civica Platform - Deployment Script"
        echo ""
        echo "Usage: $0 <command> [options]"
        echo ""
        echo "Commands:"
        echo "  up              Start all services"
        echo "  down            Stop all services"
        echo "  logs [service]  View service logs"
        echo "  build           Build Docker images"
        echo "  push [registry] Push images to registry"
        echo "  health          Check service health"
        echo "  migrate         Run database migrations"
        echo "  backup          Backup database and uploads"
        echo "  restore [file]  Restore from backup"
        echo "  clean           Remove all containers and volumes"
        echo ""
        echo "Examples:"
        echo "  $0 up                          # Start all services"
        echo "  $0 logs backend                # View backend logs"
        echo "  $0 push gcr.io myuser        # Push to Google Container Registry"
        echo "  $0 backup                      # Create backup"
        echo "  $0 restore ./backups/latest    # Restore backup"
        ;;
esac

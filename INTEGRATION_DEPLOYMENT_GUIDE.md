# Civica Platform - Integration & Deployment Guide

## Overview

This guide provides step-by-step instructions for integrating the Civica frontend with the backend, configuring the database, and deploying the entire system as a production-grade civic issue reporting platform.

## Table of Contents

1. [Environment Setup](#environment-setup)
2. [Development Environment](#development-environment)
3. [API Integration](#api-integration)
4. [Database Configuration](#database-configuration)
5. [Building for Production](#building-for-production)
6. [Deployment](#deployment)
7. [Monitoring & Troubleshooting](#monitoring--troubleshooting)

---

## Environment Setup

### Prerequisites

- **Node.js** 18.0.0 or higher
- **Python** 3.10 or higher
- **Git** for version control
- **PostgreSQL** or **MySQL** (optional, for production database)

### Project Structure

```
Civica/
├── frontend/              # React application
│   ├── src/
│   ├── package.json
│   ├── vite.config.js
│   ├── .env.development
│   └── .env.production
│
├── backend/               # FastAPI application
│   ├── app/
│   ├── requirements.txt
│   └── .env.example
│
└── docker-compose.yml     # Docker orchestration (optional)
```

---

## Development Environment

### 1. Frontend Setup

#### Clone and Install Dependencies

```bash
cd front_end
npm install
```

#### Create Development Environment File

The `.env.development` file is already created with default values:
- `VITE_API_URL=http://localhost:8000`
- `VITE_ENVIRONMENT=development`
- `VITE_DEBUG=true`

#### Start Development Server

```bash
npm run dev
```

The application will be available at `http://localhost:3000` with automatic proxy to backend at `http://localhost:8000`.

### 2. Backend Setup

#### Install Python Dependencies

```bash
cd backend
pip install -r requirements.txt
```

#### Create Environment File

Copy `.env.example` to `.env` and update values:

```bash
cp .env.example .env
```

Key configurations:
```env
DATABASE_URL=sqlite:///./civica.db
ENVIRONMENT=development
DEBUG=true
SERVER_HOST=0.0.0.0
SERVER_PORT=8000
SECRET_KEY=dev-secret-key-change-in-production
CORS_ORIGINS=["http://localhost:3000", "http://127.0.0.1:3000"]
```

#### Initialize Database

```bash
python backend/app/core/database.py
```

This creates the SQLite database with all required tables.

#### Start Backend Server

```bash
uvicorn backend.app.main:app --host 0.0.0.0 --port 8000 --reload
```

Or using the Gunicorn production server:

```bash
gunicorn -w 4 -b 0.0.0.0:8000 backend.app.main:app
```

### 3. Verify Integration

#### Health Check

```bash
curl http://localhost:8000/api/health
```

Expected response:
```json
{
  "status": "healthy",
  "environment": "development",
  "database": "connected"
}
```

#### Test API Endpoint

```bash
curl http://localhost:3000/api/posts
```

Should proxy to `http://localhost:8000/api/posts` and return posts data.

---

## API Integration

### API Service Configuration

The frontend uses a centralized API service (`src/services/api.js`) that:
- Manages all API endpoints
- Handles authentication tokens
- Implements retry logic
- Provides error handling
- Supports file uploads

### Using the API Service in Components

#### Example: Fetching Data

```jsx
import { useEffect, useState } from 'react';
import { apiClient, API_ENDPOINTS } from '../services/api';

function Dashboard() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPosts = async () => {
      try {
        const response = await apiClient.get(API_ENDPOINTS.POSTS);
        setPosts(response.data);
      } catch (error) {
        console.error('Failed to fetch posts:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchPosts();
  }, []);

  // ... render component
}
```

#### Example: Authentication

```jsx
import { useAuth } from '../context/AuthContext';

function LoginPage() {
  const { login, error, loading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      await login(email, password);
      // Redirect to dashboard
    } catch (err) {
      // Error is already set in context
    }
  };

  return (
    <form onSubmit={handleLogin}>
      <input value={email} onChange={(e) => setEmail(e.target.value)} />
      <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
      <button disabled={loading}>
        {loading ? 'Logging in...' : 'Login'}
      </button>
      {error && <p className="error">{error}</p>}
    </form>
  );
}
```

#### Example: File Upload

```jsx
import { apiClient, API_ENDPOINTS } from '../services/api';

async function uploadImage(file) {
  try {
    const response = await apiClient.uploadFile(
      API_ENDPOINTS.UPLOAD_IMAGE,
      file,
      'image',
      { title: 'My Issue', description: 'Description' }
    );
    return response.data;
  } catch (error) {
    console.error('Upload failed:', error);
  }
}
```

### Available API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/auth/login` | POST | User login |
| `/api/auth/signup` | POST | User registration |
| `/api/auth/logout` | POST | User logout |
| `/api/auth/me` | GET | Get current user |
| `/api/posts` | GET | List all posts |
| `/api/posts` | POST | Create new post |
| `/api/posts/{id}` | GET | Get post details |
| `/api/posts/{id}` | PUT | Update post |
| `/api/posts/{id}` | DELETE | Delete post |
| `/api/comments` | GET/POST | Manage comments |
| `/api/maps/markers` | GET | Get map markers |
| `/api/analytics/overview` | GET | Analytics data |
| `/api/health` | GET | Health check |
| `/api/status` | GET | System status |

---

## Database Configuration

### SQLite (Development)

Default configuration for development:
```env
DATABASE_URL=sqlite:///./civica.db
```

Database file location: `backend/civica.db`

### PostgreSQL (Production)

#### Install PostgreSQL

```bash
# Windows
# Download from https://www.postgresql.org/download/windows/

# Linux
sudo apt-get install postgresql postgresql-contrib

# macOS
brew install postgresql
```

#### Create Database and User

```bash
createdb civica
psql civica -c "CREATE USER civica WITH PASSWORD 'your-secure-password';"
psql civica -c "GRANT ALL PRIVILEGES ON DATABASE civica TO civica;"
```

#### Update Configuration

```env
DATABASE_URL=postgresql://civica:your-secure-password@localhost:5432/civica
DB_POOL_SIZE=20
DB_MAX_OVERFLOW=40
```

### MySQL (Alternative)

#### Create Database

```bash
mysql -u root -p
CREATE DATABASE civica CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'civica'@'localhost' IDENTIFIED BY 'your-secure-password';
GRANT ALL PRIVILEGES ON civica.* TO 'civica'@'localhost';
FLUSH PRIVILEGES;
```

#### Update Configuration

```env
DATABASE_URL=mysql+pymysql://civica:your-secure-password@localhost:3306/civica
```

### Database Migrations

Create migration for current models:

```bash
cd backend
alembic init -t async migrations
alembic revision --autogenerate -m "Initial migration"
alembic upgrade head
```

---

## Building for Production

### Frontend Build

#### Build Optimized Bundle

```bash
cd front_end
npm run build
```

This creates:
- Optimized production build in `dist/` directory
- Minified JavaScript with tree-shaking
- Code-split bundles for optimal loading
- ~200KB gzipped bundle size

#### Production Environment Variables

Update `.env.production`:

```env
VITE_API_URL=/api
VITE_ENVIRONMENT=production
VITE_DEBUG=false
VITE_GOOGLE_MAPS_API_KEY=YOUR_PRODUCTION_KEY
```

#### Preview Production Build

```bash
npm run preview
```

Serves the production build at `http://localhost:4173` for testing.

### Backend Build

#### Create Production Requirements

```bash
pip freeze > requirements-prod.txt
```

#### Build Docker Image (Recommended)

Create `Dockerfile` for backend:

```dockerfile
FROM python:3.11-slim

WORKDIR /app

# Install dependencies
RUN apt-get update && apt-get install -y \
    build-essential \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Copy requirements and install Python dependencies
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY backend/ .

# Create non-root user
RUN useradd -m -u 1000 civica && chown -R civica:civica /app
USER civica

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:8000/api/health || exit 1

# Run application
CMD ["gunicorn", "-w", "4", "-b", "0.0.0.0:8000", "app.main:app", "--timeout", "120"]
```

Build the image:

```bash
docker build -t civica-backend:latest -f Dockerfile .
```

---

## Deployment

### Option 1: Docker Compose (Recommended)

Create `docker-compose.yml`:

```yaml
version: '3.8'

services:
  db:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: civica
      POSTGRES_USER: civica
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U civica"]
      interval: 10s
      timeout: 5s
      retries: 5

  backend:
    build: 
      context: .
      dockerfile: Dockerfile
    environment:
      DATABASE_URL: postgresql://civica:${DB_PASSWORD}@db:5432/civica
      ENVIRONMENT: production
      SECRET_KEY: ${SECRET_KEY}
    ports:
      - "8000:8000"
    depends_on:
      db:
        condition: service_healthy
    volumes:
      - ./uploads:/app/uploads
    restart: unless-stopped

  frontend:
    image: node:18-alpine as builder
    working_dir: /app
    steps:
      - COPY front_end .
      - RUN npm install
      - RUN npm run build
    
    image: nginx:alpine
    ports:
      - "80:80"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./front_end/dist:/usr/share/nginx/html
    depends_on:
      - backend
    restart: unless-stopped

volumes:
  postgres_data:
```

Deploy:

```bash
docker-compose up -d
```

### Option 2: Traditional Server

#### System Requirements

- Ubuntu 20.04+ or similar Linux distribution
- Nginx (reverse proxy)
- Gunicorn (WSGI server)
- PostgreSQL (production database)

#### Install Dependencies

```bash
sudo apt-get update && sudo apt-get upgrade -y
sudo apt-get install -y python3 python3-pip python3-venv nginx postgresql
```

#### Setup Application

```bash
# Clone repository
git clone <repo-url> /var/www/civica
cd /var/www/civica

# Create virtual environment
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r backend/requirements.txt

# Setup environment
cp backend/.env.example backend/.env
# Edit backend/.env with production values
```

#### Configure Nginx

Create `/etc/nginx/sites-available/civica`:

```nginx
upstream backend {
    server 127.0.0.1:8000;
}

server {
    listen 80;
    server_name civica.com www.civica.com;

    # Redirect to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name civica.com www.civica.com;

    # SSL Certificate
    ssl_certificate /etc/letsencrypt/live/civica.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/civica.com/privkey.pem;

    # Client body size (for uploads)
    client_max_body_size 100M;

    # Frontend
    location / {
        root /var/www/civica/front_end/dist;
        try_files $uri $uri/ /index.html;
        
        # Cache busting for assets
        location /assets {
            expires 30d;
            add_header Cache-Control "public, immutable";
        }
    }

    # Backend API
    location /api/ {
        proxy_pass http://backend;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;

        # Timeouts for large uploads
        proxy_read_timeout 300s;
        proxy_connect_timeout 75s;
    }

    # Uploads
    location /uploads/ {
        alias /var/www/civica/uploads/;
        expires 7d;
    }
}
```

Enable the site:

```bash
sudo ln -s /etc/nginx/sites-available/civica /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

#### Create Systemd Service

Create `/etc/systemd/system/civica-backend.service`:

```ini
[Unit]
Description=Civica Backend
After=network.target

[Service]
Type=notify
User=www-data
WorkingDirectory=/var/www/civica
Environment="PATH=/var/www/civica/venv/bin"
ExecStart=/var/www/civica/venv/bin/gunicorn \
    -w 4 \
    -b 127.0.0.1:8000 \
    --timeout 120 \
    --access-logfile /var/log/civica/access.log \
    --error-logfile /var/log/civica/error.log \
    backend.app.main:app

Restart=on-failure
RestartSec=10

[Install]
WantedBy=multi-user.target
```

Enable and start:

```bash
sudo systemctl enable civica-backend
sudo systemctl start civica-backend
```

#### SSL Certificate (Let's Encrypt)

```bash
sudo apt-get install certbot python3-certbot-nginx
sudo certbot certonly --nginx -d civica.com -d www.civica.com
sudo certbot renew --dry-run
```

---

## Monitoring & Troubleshooting

### Health Checks

#### Frontend Health

```bash
curl http://localhost:3000
```

#### Backend Health

```bash
curl http://localhost:8000/api/health
```

Expected response:
```json
{
  "status": "healthy",
  "timestamp": "2024-01-15T10:30:00Z",
  "version": "1.0.0",
  "database": "connected"
}
```

### Common Issues

#### CORS Errors

**Problem**: Cross-origin requests blocked

**Solution**:
1. Check `CORS_ORIGINS` in `.env`
2. Ensure frontend URL is in the list
3. Verify `Access-Control-Allow-Origin` header

```bash
curl -H "Origin: http://localhost:3000" \
     -H "Access-Control-Request-Method: GET" \
     -H "Access-Control-Request-Headers: Content-Type" \
     http://localhost:8000/api/posts -v
```

#### API Connection Failed

**Problem**: Frontend can't reach backend

**Solution**:
1. Check `VITE_API_URL` in `.env.development` or `.env.production`
2. Verify backend is running: `curl http://localhost:8000/api/health`
3. Check Vite proxy configuration in `vite.config.js`

#### Database Connection Error

**Problem**: "connection refused" or "database locked"

**Solution**:
1. Verify `DATABASE_URL` in `.env`
2. Check database service is running
3. For PostgreSQL: `psql -U civica -d civica -c "SELECT 1;"`
4. For SQLite: Ensure file permissions allow write access

#### Authentication Issues

**Problem**: Tokens not persisting or login failing

**Solution**:
1. Check `localStorage` in browser DevTools
2. Verify `SECRET_KEY` is set in `.env`
3. Check JWT token expiration: `JWT_EXPIRATION_HOURS=24`

### Logs

#### Backend Logs

```bash
# View logs
tail -f /var/log/civica/error.log

# For Docker
docker-compose logs -f backend
```

#### Frontend Logs

Check browser console:
- **Development**: `http://localhost:3000` → DevTools Console
- **Production**: Check nginx logs: `/var/log/nginx/error.log`

### Performance Optimization

#### Frontend

1. Enable compression:
```javascript
// vite.config.js
import compress from 'vite-plugin-compress';

export default {
  plugins: [compress()]
};
```

2. Monitor bundle size:
```bash
npm run build -- --report
```

3. Use Code Splitting:
```jsx
import { lazy, Suspense } from 'react';

const Dashboard = lazy(() => import('./pages/Dashboard'));

<Suspense fallback={<Loading />}>
  <Dashboard />
</Suspense>
```

#### Backend

1. Enable caching:
```env
ENABLE_CACHE=true
CACHE_BACKEND=redis
CACHE_TTL=3600
```

2. Use connection pooling:
```env
DB_POOL_SIZE=20
DB_MAX_OVERFLOW=40
```

3. Enable query optimization:
```env
DB_ECHO=false
SLOW_QUERY_THRESHOLD=1.0
```

---

## Summary

The Civica platform is now fully integrated and ready for deployment. Follow these steps:

1. ✅ **Development**: Start frontend and backend locally
2. ✅ **Testing**: Verify API integration with health checks
3. ✅ **Build**: Create production bundles
4. ✅ **Deploy**: Use Docker Compose or traditional server setup
5. ✅ **Monitor**: Use health checks and logs for monitoring

For additional support, refer to:
- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [React Documentation](https://react.dev/)
- [Vite Documentation](https://vitejs.dev/)

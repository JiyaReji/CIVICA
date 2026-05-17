# Civica Platform - Quick Start Guide

**Get the platform running in 5 minutes!**

---

## Option 1: Docker Compose (Fastest - 5 minutes)

### Step 1: Prepare Environment
```bash
cp .env.example .env
```

Edit `.env` and update:
- `DB_PASSWORD` - Use a secure password
- `SECRET_KEY` - Generate with: `openssl rand -base64 32`
- `GOOGLE_MAPS_API_KEY` - Get from https://console.cloud.google.com/

### Step 2: Start Services
```bash
./deploy.sh up
```

### Step 3: Access Application
```
Frontend:  http://localhost:80
API Docs:  http://localhost:8000/api/docs
Database:  PostgreSQL on localhost:5432
```

### Step 4: Health Check
```bash
./deploy.sh health
```

---

## Option 2: Local Development (10 minutes)

### Backend Setup
```bash
cd backend
python3 -m venv venv
source venv/bin/activate    # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
```

Start in Terminal 1:
```bash
cd backend
source venv/bin/activate
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### Frontend Setup
```bash
cd front_end
npm install
```

Start in Terminal 2:
```bash
cd front_end
npm run dev
```

### Access Application
```
Frontend:  http://localhost:3000
API:       http://localhost:8000/api/health
```

---

## Option 3: Automated Setup (Recommended)

```bash
./setup-dev.sh
```

This will:
- Install all dependencies
- Create environment files
- Optionally start all services

---

## Verify Installation

### Check Backend
```bash
curl http://localhost:8000/api/health
```

Expected response:
```json
{
  "status": "healthy",
  "database": "connected",
  "version": "1.0.0"
}
```

### Check Frontend
Open browser: `http://localhost:3000` or `http://localhost:80`

Should see:
- Professional login page
- Responsive design
- No console errors

---

## Common Issues

### Docker containers won't start
```bash
# Check logs
docker-compose logs

# Verify .env file exists
ls -la .env

# Check port conflicts
lsof -i :8000    # Backend
lsof -i :80      # Frontend
```

### Cannot connect to API
1. Verify backend is running: `curl http://localhost:8000/api/health`
2. Check `VITE_API_URL` in frontend `.env.development`
3. Check CORS in backend `.env`

### Database errors
1. Verify PostgreSQL is running (if using Docker)
2. Check `DATABASE_URL` in `.env`
3. Verify credentials are correct

---

## Next Steps

### 1. Create Test Account
1. Go to http://localhost:3000 (or localhost:80)
2. Click "Sign Up"
3. Create account with email and password
4. Log in

### 2. Test Features
- Create an issue with title and description
- Upload an image
- Check location on map
- View analytics dashboard

### 3. Deploy to Production
```bash
# Build production images
./deploy.sh build

# Start production services
./deploy.sh up

# Configure SSL/TLS
# (See INTEGRATION_DEPLOYMENT_GUIDE.md)
```

---

## Documentation

- **Full Setup Guide**: [INTEGRATION_DEPLOYMENT_GUIDE.md](INTEGRATION_DEPLOYMENT_GUIDE.md)
- **Deployment Checklist**: [DEPLOYMENT_CHECKLIST_PRODUCTION.md](DEPLOYMENT_CHECKLIST_PRODUCTION.md)
- **API Documentation**: http://localhost:8000/api/docs (Swagger UI)
- **Project Overview**: [README_PRODUCTION.md](README_PRODUCTION.md)

---

## Useful Commands

### Docker
```bash
./deploy.sh up                    # Start all services
./deploy.sh down                  # Stop services
./deploy.sh logs backend          # View backend logs
./deploy.sh logs frontend         # View frontend logs
./deploy.sh health                # Check health
./deploy.sh backup                # Create backup
./deploy.sh restore               # Restore backup
```

### Frontend Development
```bash
cd front_end
npm run dev                       # Start dev server
npm run build                     # Build for production
npm run lint                      # Check code quality
npm run type-check                # Check TypeScript
```

### Backend Development
```bash
cd backend
source venv/bin/activate
uvicorn app.main:app --reload     # Dev server with reload
pytest tests/                     # Run tests
python -m pytest --cov           # Coverage report
```

---

## Architecture

```
User Browser
    ↓
Nginx Reverse Proxy (Port 80)
    ├─→ React Frontend (Vite)
    └─→ FastAPI Backend (Port 8000)
        ├─→ PostgreSQL Database
        ├─→ Redis Cache (optional)
        └─→ File Storage
```

---

## API Quick Reference

### Authentication
```bash
# Login
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password"}'

# Get current user
curl -X GET http://localhost:8000/api/auth/me \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Issues
```bash
# List issues
curl http://localhost:8000/api/posts

# Create issue
curl -X POST http://localhost:8000/api/posts \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Pothole","description":"On Main St","location":"40.7128,-74.0060"}'

# Get issue details
curl http://localhost:8000/api/posts/1
```

---

## Performance Expectations

| Metric | Expected |
|--------|----------|
| Frontend Load Time | 2-3 seconds |
| API Response Time | 100-200ms |
| Database Query | < 100ms |
| Health Check | 30 second intervals |

---

## Security Notes

⚠️ **Before Production:**
1. Change `SECRET_KEY` to a secure random value
2. Change `DB_PASSWORD` to a secure password
3. Add your domain to `CORS_ORIGINS`
4. Set `DEBUG=false` in `.env`
5. Install SSL/TLS certificate
6. Restrict firewall rules

---

## Support

- 📖 See [INTEGRATION_DEPLOYMENT_GUIDE.md](INTEGRATION_DEPLOYMENT_GUIDE.md) for detailed instructions
- 🐛 Check logs: `./deploy.sh logs`
- 💬 Check browser console for frontend errors
- 📊 View API docs: http://localhost:8000/api/docs

---

## Success! 🎉

Your Civica platform is now running!

**Next**: Configure your production environment and deploy to a live server.

See [INTEGRATION_DEPLOYMENT_GUIDE.md](INTEGRATION_DEPLOYMENT_GUIDE.md) for production deployment instructions.

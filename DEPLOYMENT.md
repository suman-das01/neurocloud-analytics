# Deployment Guide

This project is organized as an npm workspace with separate `frontend` and `backend` applications.

## Production Architecture

- Frontend: deploy the Vite build output from `frontend/dist`
- Backend: deploy the Express server from `backend`
- Database: MongoDB Atlas is recommended for production
- Realtime: Socket.io is served from the backend process
- AI: Gemini API requests are made from the backend only

## Required Environment Variables

### Frontend

```env
VITE_API_URL=https://api.your-domain.com/api
VITE_SOCKET_URL=https://api.your-domain.com
```

### Backend

```env
NODE_ENV=production
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/cloud-analytics-dashboard
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=https://app.your-domain.com
GEMINI_API_KEY=your_gemini_api_key
```

## Backend Deployment

### Option 1: Render, Railway, Fly.io, or similar Node host

1. Set the root directory to `backend`
2. Install command:

```bash
npm install
```

3. Start command:

```bash
npm start
```

4. Add the backend environment variables shown above

### Option 2: VPS or VM

```bash
git clone <repository-url>
cd cloud-analytics-dashboard
npm install
cd backend
npm start
```

Use a process manager such as PM2:

```bash
pm2 start server.js --name cloud-analytics-backend
pm2 save
```

## Frontend Deployment

### Vercel or Netlify

1. Use `frontend` as the project root
2. Build command:

```bash
npm install
npm run build
```

3. Publish directory:

```bash
dist
```

4. Add the frontend environment variables shown above

## Production Checklist

- Use MongoDB Atlas or a secured MongoDB instance
- Set a strong `JWT_SECRET`
- Restrict `CLIENT_URL` to the deployed frontend domain
- Serve the backend over HTTPS in production
- Store secrets in the platform environment manager, not in source control
- Monitor backend logs and Socket.io connection health

## Smoke Test

After deployment, verify:

```bash
curl https://api.your-domain.com/api/health
```

Then confirm:

- Login and registration work
- Protected routes redirect correctly
- Dashboard data loads from the API
- Gemini insights endpoint responds
- Socket.io updates are received after analytics or revenue changes

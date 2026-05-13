# Installation Guide

## Prerequisites

- Node.js 20.19 or newer
- npm 9 or newer
- MongoDB running locally or a MongoDB Atlas connection string

## 1. Install Dependencies

From the repository root:

```bash
npm install
```

This installs the root workspace plus both `frontend` and `backend`.

## 2. Configure Environment Files

Create the frontend environment file:

```bash
cp frontend/.env.example frontend/.env
```

Create the backend environment file:

```bash
cp backend/.env.example backend/.env
```

Recommended local values:

```env
# frontend/.env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

```env
# backend/.env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/cloud-analytics-dashboard
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
GEMINI_API_KEY=your_gemini_api_key
```

## 3. Start MongoDB

Use one of the following:

- Local MongoDB service
- MongoDB Atlas
- A Dockerized MongoDB container

Example local start command, if MongoDB is installed as a service:

```bash
mongod
```

## 4. Run the Project

From the repository root:

```bash
npm run dev
```

This starts:

- Frontend on `http://localhost:5173`
- Backend on `http://localhost:5000`

## 5. Production Build

```bash
npm run build
```

## Troubleshooting

- If the backend fails on startup, confirm MongoDB is reachable and `MONGODB_URI` is valid.
- If the frontend cannot call the API, confirm `CLIENT_URL` in `backend/.env` includes `http://localhost:5173`.
- If login fails, confirm the backend is running and `JWT_SECRET` is set.
- If Socket.io does not connect, confirm `VITE_SOCKET_URL` points to the backend origin.
- If Gemini insights return a fallback message, confirm `GEMINI_API_KEY` is valid.

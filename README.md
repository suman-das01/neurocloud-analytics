# Cloud Analytics Dashboard

Production-ready full-stack SaaS dashboard with a React/Vite frontend and an Express/MongoDB backend. The platform includes JWT authentication, protected routes, Gemini-powered analytics insights, Socket.io realtime updates, and a neon glassmorphism dashboard UI.
## Prerequisites

- Node.js 20.19 or newer
- npm 9 or newer
- MongoDB running locally or a MongoDB Atlas URI

## Stack

- Frontend: React, Vite, Tailwind CSS, Framer Motion, Recharts, Axios, Socket.io Client
- Backend: Node.js, Express, MongoDB, Mongoose, JWT, bcrypt, Socket.io
- AI: Gemini API integration for analytics summaries and recommendations

## Workspace Commands

Run everything from the repository root:

```bash
npm install
npm run dev
```

Additional commands:

```bash
npm run dev:frontend
npm run dev:backend
npm run build
npm run start
```

## Environment Setup

1. Copy the frontend example file:

```bash
cp frontend/.env.example frontend/.env
```

2. Copy the backend example file:

```bash
cp backend/.env.example backend/.env
```

3. Start MongoDB locally or provide a MongoDB Atlas URI in `backend/.env`.

## Documentation

- Installation guide: [docs/INSTALLATION.md](/d:/cloud-analytics-dashboard/docs/INSTALLATION.md)
- Deployment guide: [DEPLOYMENT.md](/d:/cloud-analytics-dashboard/DEPLOYMENT.md)
- API documentation: [docs/API.md](/d:/cloud-analytics-dashboard/docs/API.md)
- Folder structure: [docs/FOLDER_STRUCTURE.md](/d:/cloud-analytics-dashboard/docs/FOLDER_STRUCTURE.md)

## Verified Checks

- `npm install` completed successfully at the workspace root
- `npm run build` completed successfully for the frontend
- Backend source files passed `node --check`

## Notes

- Frontend dev server: `http://localhost:5173`
- Backend API: `http://localhost:5000/api`
- Socket.io server: `http://localhost:5000`
- MongoDB must be reachable before the backend can fully boot

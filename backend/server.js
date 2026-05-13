import { env } from './config/env.js';
import http from 'http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { Server } from 'socket.io';
import authRoutes from './routes/auth.js';
import analyticsRoutes from './routes/analytics.js';
import aiRoutes from './routes/ai.js';
import assistantRoutes from './routes/assistant.js';
import dashboardRoutes from './routes/dashboard.js';
import reportsRoutes from './routes/reports.js';
import trackRoutes from './routes/track.js';
import revenueRoutes from './routes/revenue.js';
import websiteRoutes from './routes/websites.js';
import { connectDatabase } from './services/databaseService.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import { initializeSocket } from './services/socketService.js';

const app = express();
const server = http.createServer(app);
app.set('trust proxy', 1);

const allowedOrigins = env.CLIENT_URL
  ? env.CLIENT_URL.split(',').map((origin) => origin.trim())
  : ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:3000'];

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    credentials: true
  }
});

initializeSocket(io);
app.set('io', io);

const trackingCors = cors({
  origin: true,
  credentials: false
});

app.use(
  '/api/track',
  trackingCors,
  express.json({ limit: '256kb' }),
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5000,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message: 'Tracking rate limit reached. Please retry shortly.'
    }
  }),
  trackRoutes
);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error('Origin not allowed by CORS'));
    },
    credentials: true
  })
);
app.use(
  helmet({
    crossOriginResourcePolicy: {
      policy: 'cross-origin'
    }
  })
);
app.use(
  compression({
    filter: (req, res) => {
      if (req.headers['x-neurocloud-stream']) {
        return false;
      }

      return compression.filter(req, res);
    }
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));

app.use(
  '/api',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    skip: (req) => req.path.startsWith('/track'),
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      message: 'Too many requests from this IP. Please try again later.'
    }
  })
);

app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Cloud Analytics backend is running.',
    timestamp: new Date().toISOString()
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/assistant', assistantRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/revenue', revenueRoutes);
app.use('/api/websites', websiteRoutes);

app.use(notFound);
app.use(errorHandler);

const PORT = env.PORT;

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(
      `Port ${PORT} is already in use. Stop the existing backend process or change PORT in backend/.env.`
    );
    process.exit(1);
  }

  console.error('Server failed to start:', error.message);
  process.exit(1);
});

const startServer = async () => {
  try {
    if (!env.MONGODB_URI) {
      throw new Error('MONGODB_URI must be defined in backend/.env.');
    }

    if (env.NODE_ENV === 'production' && !env.HAS_CUSTOM_JWT_SECRET) {
      throw new Error('JWT_SECRET must be configured in production.');
    }

    await connectDatabase();

    server.listen(PORT, () => {
      console.log(`Backend server listening on port ${PORT}`);
      if (!env.HAS_CUSTOM_JWT_SECRET) {
        console.log('Using fallback development JWT secret.');
      }
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
};

startServer();

const shutdown = (signal) => {
  console.log(`${signal} received. Closing backend server...`);
  server.close(() => {
    console.log('Backend server stopped cleanly.');
    process.exit(0);
  });
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (error) => {
  console.error('Unhandled promise rejection:', error);
  shutdown('unhandledRejection');
});

import express, { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { config } from './config/env';
import { logger } from './utils/logger';
import { ErrorResponse } from './types';

// Create Express application
const app: Application = express();

// =====================================================
// SECURITY MIDDLEWARE
// =====================================================

// Helmet helps secure Express apps by setting various HTTP headers
app.use(helmet());

// CORS configuration
app.use(cors({
  origin: config.server.frontendUrl,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: config.rateLimit.windowMinutes * 60 * 1000,
  max: config.rateLimit.maxRequests,
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/', limiter);

// =====================================================
// BODY PARSING MIDDLEWARE
// =====================================================

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// =====================================================
// REQUEST LOGGING MIDDLEWARE
// =====================================================

app.use((req: Request, _res: Response, next: NextFunction) => {
  logger.info(`${req.method} ${req.path}`, {
    ip: req.ip,
    userAgent: req.get('user-agent'),
  });
  next();
});

// =====================================================
// HEALTH CHECK ENDPOINT
// =====================================================

app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'Server is healthy',
    timestamp: new Date().toISOString(),
    environment: config.server.nodeEnv,
  });
});

// Root endpoint
app.get('/', (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'RAG Chatbot API',
    version: '1.0.0',
    documentation: '/api/docs',
  });
});

// =====================================================
// API ROUTES
// =====================================================

import authRoutes from './routes/auth.routes';
import chatRoutes from './routes/chat.routes';
import clientRoutes from './routes/client.routes';
import adminRoutes from './routes/admin.routes';
import documentRoutes from './routes/documents.routes';

app.use('/api/auth', authRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/clients', clientRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/admin/documents', documentRoutes);

// =====================================================
// 404 HANDLER
// =====================================================

app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
    path: req.path,
  });
});

// =====================================================
// ERROR HANDLING MIDDLEWARE
// =====================================================

app.use((err: any, req: Request, res: Response, _next: NextFunction) => {
  logger.error('Error occurred:', {
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
  });

  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal server error';

  const errorResponse: ErrorResponse = {
    success: false,
    message,
  };

  // Include stack trace in development
  if (config.logging.debugMode && err.stack) {
    errorResponse.stack = err.stack;
  }

  res.status(statusCode).json(errorResponse);
});

export default app;

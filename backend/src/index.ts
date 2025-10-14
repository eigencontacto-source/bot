import app from './app';
import { config } from './config/env';
import { logger } from './utils/logger';
import { initializeDatabase, testDatabaseConnection } from './config/database';
import { initializeOpenAI, testOpenAIConnection } from './config/openai';

/**
 * Start the server
 */
async function startServer() {
  try {
    logger.info('🚀 Starting RAG Chatbot Backend Server...');
    logger.info(`Environment: ${config.server.nodeEnv}`);
    logger.info(`Port: ${config.server.port}`);

    // Initialize services
    logger.info('📦 Initializing services...');
    
    // Initialize Database
    initializeDatabase();
    const dbConnected = await testDatabaseConnection();
    if (!dbConnected) {
      throw new Error('Database connection failed');
    }

    // Initialize OpenAI
    initializeOpenAI();
    const openAIConnected = await testOpenAIConnection();
    if (!openAIConnected) {
      logger.warn('⚠️ OpenAI connection test failed, but continuing anyway');
    }

    // Start listening on all network interfaces
    const server = app.listen(config.server.port, '0.0.0.0', () => {
      logger.info('='.repeat(50));
      logger.info(`✅ Server is running successfully!`);
      logger.info(`📍 URL: ${config.server.backendUrl}`);
      logger.info(`🏥 Health: ${config.server.backendUrl}/health`);
      logger.info(`🌐 Frontend: ${config.server.frontendUrl}`);
      logger.info(`🔗 Local: http://localhost:${config.server.port}`);
      logger.info(`🌍 Network: http://0.0.0.0:${config.server.port}`);
      logger.info('='.repeat(50));
    });

    // Graceful shutdown
    const gracefulShutdown = async (signal: string) => {
      logger.info(`\n${signal} received. Starting graceful shutdown...`);
      
      server.close(() => {
        logger.info('✅ HTTP server closed');
        process.exit(0);
      });

      // Force close after 10 seconds
      setTimeout(() => {
        logger.error('❌ Could not close connections in time, forcefully shutting down');
        process.exit(1);
      }, 10000);
    };

    // Handle shutdown signals
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

  } catch (error) {
    logger.error('❌ Failed to start server:', error);
    process.exit(1);
  }
}

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason: any, _promise: Promise<any>) => {
  logger.error('Unhandled Promise Rejection:', {
    reason: reason?.message || reason,
    stack: reason?.stack,
  });
});

// Handle uncaught exceptions
process.on('uncaughtException', (error: Error) => {
  logger.error('Uncaught Exception:', {
    error: error.message,
    stack: error.stack,
  });
  process.exit(1);
});

// Start the server
startServer();

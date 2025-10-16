import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../services/auth.service';
import logger from '../utils/logger';

// Extend Express Request type to include client info
declare global {
  namespace Express {
    interface Request {
      clientId?: string;
      username?: string;
    }
  }
}

/**
 * Middleware to require authentication
 * Validates JWT token and injects client info into request
 */
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader) {
      return res.status(401).json({
        success: false,
        message: 'No se proporcionó token de autenticación',
      });
    }

    // Extract token from "Bearer <token>" format
    const token = authHeader.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Token inválido',
      });
    }

    // Verify token
    const payload = verifyToken(token);
    
    if (!payload) {
      return res.status(401).json({
        success: false,
        message: 'Token expirado o inválido',
      });
    }

    // Inject client info into request
    req.clientId = payload.clientId;
    req.username = payload.username;

    logger.debug(`Authenticated request from user: ${payload.username}`);

    return next();
  } catch (error) {
    logger.error('Error in auth middleware:', error);
    return res.status(500).json({
      success: false,
      message: 'Error del servidor',
    });
  }
}

/**
 * Middleware to optionally authenticate
 * Does not block the request if no token provided
 * Useful for routes that work with or without auth
 */
export function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader) {
      return next();
    }

    const token = authHeader.replace('Bearer ', '');
    
    if (token) {
      const payload = verifyToken(token);
      
      if (payload) {
        req.clientId = payload.clientId;
        req.username = payload.username;
        logger.debug(`Optional auth: user ${payload.username} identified`);
      }
    }

    next();
  } catch (error) {
    logger.error('Error in optional auth middleware:', error);
    next(); // Continue even if error
  }
}

/**
 * Middleware to check if user has specific permissions
 * Must be used after requireAuth
 */
export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  // For now, we don't have admin roles
  // This is a placeholder for future implementation
  // You could check if username is in an admin list, or check a role field
  
  if (!req.clientId) {
    return res.status(401).json({
      success: false,
      message: 'No autorizado',
    });
  }

  // TODO: Implement admin check
  // For now, allow all authenticated users
  return next();
}

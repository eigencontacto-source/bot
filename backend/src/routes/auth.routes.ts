import { Router, Request, Response } from 'express';
import { supabase } from '../config/database';
import { 
  authenticateClient, 
  createClientWithAuth,
  updateClientPassword,
  verifyToken
} from '../services/auth.service';
import logger from '../utils/logger';

const router = Router();

/**
 * POST /api/auth/login
 * Authenticate client with username and password
 */
router.post('/login', async (req: Request, res: Response) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Usuario y contraseña son requeridos',
      });
    }

    const result = await authenticateClient(username, password);

    if (result.success) {
      logger.info(`Login successful for user: ${username}`);
      return res.status(200).json(result);
    } else {
      return res.status(401).json(result);
    }
  } catch (error) {
    logger.error('Error in login route:', error);
    return res.status(500).json({
      success: false,
      message: 'Error del servidor',
    });
  }
});

/**
 * POST /api/auth/identify
 * Identify a client by their unique identifier (email, username, or custom ID)
 */
router.post('/identify', async (req: Request, res: Response) => {
  try {
    const { identifier } = req.body;

    if (!identifier || typeof identifier !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Identifier is required',
      });
    }

    logger.info(`Client identification request: ${identifier}`);

    // Search for client by email or client_identifier
    const { data: client, error } = await supabase
      .from('clients')
      .select('id, name, email, phone, client_identifier, status')
      .or(`email.eq.${identifier},client_identifier.eq.${identifier}`)
      .single();

    if (error || !client) {
      logger.warn(`Client not found: ${identifier}`);
      return res.status(404).json({
        success: false,
        error: 'Client not found',
      });
    }

    if (client.status !== 'active') {
      logger.warn(`Inactive client attempted access: ${identifier}`);
      return res.status(403).json({
        success: false,
        error: 'Client account is not active',
      });
    }

    logger.info(`Client identified successfully: ${client.id}`);

    return res.status(200).json({
      success: true,
      data: {
        clientId: client.id,
        name: client.name,
        email: client.email,
        clientIdentifier: client.client_identifier,
        accessibleCategories: [],
      },
    });
  } catch (error) {
    logger.error('Error in identify route:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
});

/**
 * POST /api/auth/register
 * Register a new client with username and password
 */
router.post('/register', async (req: Request, res: Response) => {
  try {
    const { name, email, username, password, phone, notes } = req.body;

    if (!name || !email || !username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Nombre, email, usuario y contraseña son requeridos',
      });
    }

    // Validate password strength
    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'La contraseña debe tener al menos 6 caracteres',
      });
    }

    const result = await createClientWithAuth({
      name,
      email,
      username,
      password,
      phone,
      notes,
    });

    if (result.success) {
      logger.info(`Registration successful for user: ${username}`);
      return res.status(201).json(result);
    } else {
      return res.status(400).json(result);
    }
  } catch (error) {
    logger.error('Error in register route:', error);
    return res.status(500).json({
      success: false,
      message: 'Error del servidor',
    });
  }
});

/**
 * POST /api/auth/change-password
 * Change client password (requires authentication)
 */
router.post('/change-password', async (req: Request, res: Response) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'No autorizado',
      });
    }

    const payload = verifyToken(token);
    
    if (!payload) {
      return res.status(401).json({
        success: false,
        message: 'Token inválido',
      });
    }

    const { oldPassword, newPassword } = req.body;

    if (!oldPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Contraseña actual y nueva son requeridas',
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'La nueva contraseña debe tener al menos 6 caracteres',
      });
    }

    const result = await updateClientPassword(
      payload.clientId,
      oldPassword,
      newPassword
    );

    return res.status(result.success ? 200 : 400).json(result);
  } catch (error) {
    logger.error('Error in change password route:', error);
    return res.status(500).json({
      success: false,
      message: 'Error del servidor',
    });
  }
});

/**
 * GET /api/auth/me
 * Get current authenticated user info
 */
router.get('/me', async (req: Request, res: Response) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'No autorizado',
      });
    }

    const payload = verifyToken(token);
    
    if (!payload) {
      return res.status(401).json({
        success: false,
        message: 'Token inválido',
      });
    }

    // Fetch full client details
    const { data: client, error } = await supabase
      .from('clients')
      .select('id, name, email, username, status')
      .eq('id', payload.clientId)
      .single();

    if (error || !client) {
      return res.status(404).json({
        success: false,
        message: 'Usuario no encontrado',
      });
    }

    return res.status(200).json({
      success: true,
      client: {
        id: client.id,
        name: client.name,
        email: client.email,
        username: client.username,
        status: client.status,
      },
    });
  } catch (error) {
    logger.error('Error in me route:', error);
    return res.status(500).json({
      success: false,
      message: 'Error del servidor',
    });
  }
});

/**
 * GET /api/auth/validate/:clientId
 * Validate a client session
 */
router.get('/validate/:clientId', async (req: Request, res: Response) => {
  try {
    const { clientId } = req.params;

    if (!clientId) {
      return res.status(400).json({
        success: false,
        error: 'Client ID is required',
      });
    }

    const { data: client, error } = await supabase
      .from('clients')
      .select('id, name, email, client_identifier, status')
      .eq('id', clientId)
      .single();

    if (error || !client) {
      return res.status(404).json({
        success: false,
        error: 'Client not found',
      });
    }

    if (client.status !== 'active') {
      return res.status(403).json({
        success: false,
        error: 'Client account is not active',
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        clientId: client.id,
        name: client.name,
        email: client.email,
        clientIdentifier: client.client_identifier,
        accessibleCategories: [],
      },
    });
  } catch (error) {
    logger.error('Error in validate route:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
});

export default router;

import { Router, Request, Response } from 'express';
import { supabase } from '../config/database';
import logger from '../utils/logger';
import { requireAuth } from '../middleware/auth.middleware';
import { 
  addClientSession, 
  getClientSessionHistory,
  getRecentSessions,
  analyzeClientProgress
} from '../services/client-detail.service';

const router = Router();

/**
 * GET /api/clients/sessions
 * Get session history for authenticated client
 */
router.get('/sessions', requireAuth, async (req: Request, res: Response) => {
  try {
    const clientId = req.clientId;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;
    
    const sessions = limit 
      ? await getRecentSessions(clientId!, limit)
      : await getClientSessionHistory(clientId!);
    
    return res.status(200).json({
      success: true,
      data: { sessions },
    });
  } catch (error) {
    logger.error('Error fetching sessions:', error);
    return res.status(500).json({
      success: false,
      message: 'Error al obtener historial',
    });
  }
});

/**
 * GET /api/clients/progress
 * Get client progress analysis
 */
router.get('/progress', requireAuth, async (req: Request, res: Response) => {
  try {
    const clientId = req.clientId;
    
    const progress = await analyzeClientProgress(clientId!);
    
    if (progress) {
      return res.status(200).json({
        success: true,
        data: progress,
      });
    } else {
      return res.status(404).json({
        success: false,
        message: 'No se encontró información del cliente',
      });
    }
  } catch (error) {
    logger.error('Error analyzing client progress:', error);
    return res.status(500).json({
      success: false,
      message: 'Error del servidor',
    });
  }
});

/**
 * GET /api/clients/:clientId
 * Get client information
 */
router.get('/:clientId', async (req: Request, res: Response) => {
  try {
    const { clientId } = req.params;

    if (!clientId) {
      return res.status(400).json({
        success: false,
        error: 'Client ID is required',
      });
    }

    logger.info(`Fetching client information: ${clientId}`);

    const { data: client, error } = await supabase
      .from('clients')
      .select('*')
      .eq('id', clientId)
      .single();

    if (error || !client) {
      logger.warn(`Client not found: ${clientId}`);
      return res.status(404).json({
        success: false,
        error: 'Client not found',
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        id: client.id,
        name: client.name,
        email: client.email,
        phone: client.phone,
        clientIdentifier: client.client_identifier,
        enrollmentDate: client.enrollment_date,
        status: client.status,
        notes: client.notes,
        createdAt: client.created_at,
        updatedAt: client.updated_at,
      },
    });
  } catch (error) {
    logger.error('Error in get client route:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
});

/**
 * PUT /api/clients/:clientId
 * Update client information
 */
router.put('/:clientId', async (req: Request, res: Response) => {
  try {
    const { clientId } = req.params;
    const { name, email, phone, clientIdentifier, status, notes } = req.body;

    if (!clientId) {
      return res.status(400).json({
        success: false,
        error: 'Client ID is required',
      });
    }

    logger.info(`Updating client: ${clientId}`);

    // Build update object
    const updateData: any = { updated_at: new Date().toISOString() };
    if (name !== undefined) updateData.name = name;
    if (email !== undefined) updateData.email = email;
    if (phone !== undefined) updateData.phone = phone;
    if (clientIdentifier !== undefined) updateData.client_identifier = clientIdentifier;
    if (status !== undefined) updateData.status = status;
    if (notes !== undefined) updateData.notes = notes;

    const { data: updatedClient, error } = await supabase
      .from('clients')
      .update(updateData)
      .eq('id', clientId)
      .select()
      .single();

    if (error || !updatedClient) {
      logger.error('Error updating client:', error);
      return res.status(500).json({
        success: false,
        error: 'Failed to update client',
      });
    }

    logger.info(`Client updated successfully: ${clientId}`);

    return res.status(200).json({
      success: true,
      data: {
        id: updatedClient.id,
        name: updatedClient.name,
        email: updatedClient.email,
        phone: updatedClient.phone,
        clientIdentifier: updatedClient.client_identifier,
        status: updatedClient.status,
        notes: updatedClient.notes,
        updatedAt: updatedClient.updated_at,
      },
    });
  } catch (error) {
    logger.error('Error in update client route:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
});

/**
 * DELETE /api/clients/:clientId
 * Delete a client (soft delete by setting is_active to false)
 */
router.delete('/:clientId', async (req: Request, res: Response) => {
  try {
    const { clientId } = req.params;

    if (!clientId) {
      return res.status(400).json({
        success: false,
        error: 'Client ID is required',
      });
    }

    logger.info(`Deactivating client: ${clientId}`);

    const { error } = await supabase
      .from('clients')
      .update({ status: 'inactive', updated_at: new Date().toISOString() })
      .eq('id', clientId);

    if (error) {
      logger.error('Error deactivating client:', error);
      return res.status(500).json({
        success: false,
        error: 'Failed to deactivate client',
      });
    }

    logger.info(`Client deactivated successfully: ${clientId}`);

    return res.status(200).json({
      success: true,
      message: 'Client deactivated successfully',
    });
  } catch (error) {
    logger.error('Error in delete client route:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
});

/**
 * GET /api/clients/:clientId/categories
 * Get accessible categories for a client
 */
router.get('/:clientId/categories', async (req: Request, res: Response) => {
  try {
    const { clientId } = req.params;

    if (!clientId) {
      return res.status(400).json({
        success: false,
        error: 'Client ID is required',
      });
    }

    logger.info(`Fetching categories for client: ${clientId}`);

    // For now, return all categories as clients don't have specific category restrictions
    // This can be enhanced later if needed
    logger.info(`Fetching all categories (no restrictions for client)...`);

    // Get all categories
    const { data: categories, error: categoriesError } = await supabase
      .from('categories')
      .select('id, name, description')
      .order('display_order', { ascending: true });

    if (categoriesError) {
      logger.error('Error fetching categories:', categoriesError);
      return res.status(500).json({
        success: false,
        error: 'Failed to fetch categories',
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        categories: categories || [],
      },
    });
  } catch (error) {
    logger.error('Error in get client categories route:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
});

/**
 * POST /api/clients/sessions
 * Add a new session note (requires authentication)
 */
router.post('/sessions', requireAuth, async (req: Request, res: Response) => {
  try {
    const clientId = req.clientId; // From auth middleware
    const { date, notes, topics, commitments, advisor } = req.body;
    
    if (!date || !notes) {
      return res.status(400).json({
        success: false,
        message: 'Fecha y notas son requeridas',
      });
    }
    
    const success = await addClientSession(clientId!, {
      date,
      notes,
      topics: topics || [],
      commitments,
      advisor,
    });
    
    if (success) {
      logger.info(`Session added for client ${clientId}`);
      return res.status(201).json({
        success: true,
        message: 'Sesión agregada exitosamente',
      });
    } else {
      return res.status(500).json({
        success: false,
        message: 'Error al agregar sesión',
      });
    }
  } catch (error) {
    logger.error('Error in add session route:', error);
    return res.status(500).json({
      success: false,
      message: 'Error del servidor',
    });
  }
});

export default router;

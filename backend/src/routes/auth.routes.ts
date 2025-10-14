import { Router, Request, Response } from 'express';
import { supabase } from '../config/database';
import logger from '../utils/logger';

const router = Router();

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
 * Register a new client (admin only)
 */
router.post('/register', async (req: Request, res: Response) => {
  try {
    const { name, email, phone, clientIdentifier, notes } = req.body;

    if (!name || !clientIdentifier) {
      return res.status(400).json({
        success: false,
        error: 'Name and client identifier are required',
      });
    }

    logger.info(`Registering new client: ${clientIdentifier}`);

    // Check if client already exists
    const { data: existing } = await supabase
      .from('clients')
      .select('id')
      .or(`email.eq.${email || ''},client_identifier.eq.${clientIdentifier}`)
      .single();

    if (existing) {
      return res.status(409).json({
        success: false,
        error: 'Client with this email or identifier already exists',
      });
    }

    // Create new client
    const { data: newClient, error } = await supabase
      .from('clients')
      .insert({
        name,
        email: email || null,
        phone: phone || null,
        client_identifier: clientIdentifier,
        enrollment_date: new Date().toISOString().split('T')[0],
        status: 'active',
        notes: notes || null,
      })
      .select()
      .single();

    if (error || !newClient) {
      logger.error('Error creating client:', error);
      return res.status(500).json({
        success: false,
        error: 'Failed to create client',
      });
    }

    logger.info(`Client created successfully: ${newClient.id}`);

    return res.status(201).json({
      success: true,
      data: {
        clientId: newClient.id,
        name: newClient.name,
        email: newClient.email,
        clientIdentifier: newClient.client_identifier,
        accessibleCategories: [],
      },
    });
  } catch (error) {
    logger.error('Error in register route:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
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

import { Router, Request, Response } from 'express';
import { supabase } from '../config/database';
import logger from '../utils/logger';

const router = Router();

/**
 * GET /api/admin/clients
 * Get all clients
 */
router.get('/clients', async (_req: Request, res: Response) => {
  try {
    logger.info('Fetching all clients');

    const { data: clients, error } = await supabase
      .from('clients')
      .select('id, name, email, phone, client_identifier, status, created_at, updated_at')
      .order('created_at', { ascending: false });

    if (error) {
      logger.error('Error fetching clients:', error);
      return res.status(500).json({
        success: false,
        error: 'Failed to fetch clients',
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        clients: clients || [],
        total: clients?.length || 0,
      },
    });
  } catch (error) {
    logger.error('Error in get all clients route:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
});

/**
 * GET /api/admin/categories
 * Get all categories with document counts
 */
router.get('/categories', async (_req: Request, res: Response) => {
  try {
    logger.info('Fetching all categories');

    const { data: categories, error } = await supabase
      .from('categories')
      .select('id, name, description, created_at');

    if (error) {
      logger.error('Error fetching categories:', error);
      return res.status(500).json({
        success: false,
        error: 'Failed to fetch categories',
      });
    }

    // Get document counts for each category
    const categoriesWithCounts = await Promise.all(
      (categories || []).map(async (category: any) => {
        const { count } = await supabase
          .from('documents')
          .select('*', { count: 'exact', head: true })
          .eq('category_id', category.id);

        return {
          ...category,
          documentCount: count || 0,
        };
      })
    );

    return res.status(200).json({
      success: true,
      data: {
        categories: categoriesWithCounts,
        total: categoriesWithCounts.length,
      },
    });
  } catch (error) {
    logger.error('Error in get all categories route:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
});

/**
 * GET /api/admin/documents
 * Get all documents with pagination
 */
router.get('/documents', async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = (page - 1) * limit;

    logger.info(`Fetching documents - page: ${page}, limit: ${limit}`);

    // Get total count
    const { count: totalCount } = await supabase
      .from('documents')
      .select('*', { count: 'exact', head: true });

    // Get documents with category info
    const { data: documents, error } = await supabase
      .from('documents')
      .select(`
        id,
        title,
        file_path,
        created_at,
        categories (name)
      `)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      logger.error('Error fetching documents:', error);
      return res.status(500).json({
        success: false,
        error: 'Failed to fetch documents',
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        documents: documents || [],
        pagination: {
          page,
          limit,
          total: totalCount || 0,
          totalPages: Math.ceil((totalCount || 0) / limit),
        },
      },
    });
  } catch (error) {
    logger.error('Error in get all documents route:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
});

/**
 * GET /api/admin/stats
 * Get system statistics
 */
router.get('/stats', async (_req: Request, res: Response) => {
  try {
    logger.info('Fetching system statistics');

    // Get counts
    const [
      { count: clientCount },
      { count: categoryCount },
      { count: documentCount },
      { count: embeddingCount },
      { count: sessionCount },
      { count: messageCount },
    ] = await Promise.all([
      supabase.from('clients').select('*', { count: 'exact', head: true }),
      supabase.from('categories').select('*', { count: 'exact', head: true }),
      supabase.from('documents').select('*', { count: 'exact', head: true }),
      supabase.from('document_embeddings').select('*', { count: 'exact', head: true }),
      supabase.from('chat_sessions').select('*', { count: 'exact', head: true }),
      supabase.from('chat_messages').select('*', { count: 'exact', head: true }),
    ]);

    // Get active clients
    const { count: activeClientCount } = await supabase
      .from('clients')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'active');

    // Get recent sessions
    const { data: recentSessions } = await supabase
      .from('chat_sessions')
      .select('created_at')
      .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
      .order('created_at', { ascending: false });

    return res.status(200).json({
      success: true,
      data: {
        clients: {
          total: clientCount || 0,
          active: activeClientCount || 0,
        },
        categories: categoryCount || 0,
        documents: documentCount || 0,
        embeddings: embeddingCount || 0,
        sessions: {
          total: sessionCount || 0,
          lastWeek: recentSessions?.length || 0,
        },
        messages: messageCount || 0,
      },
    });
  } catch (error) {
    logger.error('Error in get stats route:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
});

/**
 * GET /api/admin/conversations
 * Get all conversations with pagination
 */
router.get('/conversations', async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = (page - 1) * limit;

    logger.info(`Fetching conversations - page: ${page}, limit: ${limit}`);

    // Get total count
    const { count: totalCount } = await supabase
      .from('chat_sessions')
      .select('*', { count: 'exact', head: true });

    // Get sessions with client info
    const { data: sessions, error } = await supabase
      .from('chat_sessions')
      .select(`
        id,
        created_at,
        session_token,
        started_at
      `)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      logger.error('Error fetching sessions:', error);
      return res.status(500).json({
        success: false,
        error: 'Failed to fetch sessions',
      });
    }

    // Get message counts for each session
    const sessionsWithCounts = await Promise.all(
      (sessions || []).map(async (sess: any) => {
        const { count } = await supabase
          .from('chat_messages')
          .select('*', { count: 'exact', head: true })
          .eq('session_id', sess.id);

        return {
          ...sess,
          messageCount: count || 0,
        };
      })
    );

    return res.status(200).json({
      success: true,
      data: {
        sessions: sessionsWithCounts,
        pagination: {
          page,
          limit,
          total: totalCount || 0,
          totalPages: Math.ceil((totalCount || 0) / limit),
        },
      },
    });
  } catch (error) {
    logger.error('Error in get all conversations route:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
});

/**
 * DELETE /api/admin/conversations/:conversationId
 * Delete a conversation and its messages
 */
router.delete('/conversations/:conversationId', async (req: Request, res: Response) => {
  try {
    const { conversationId } = req.params;

    if (!conversationId) {
      return res.status(400).json({
        success: false,
        error: 'Conversation ID is required',
      });
    }

    logger.info(`Deleting conversation: ${conversationId}`);

    // Messages will be deleted automatically due to CASCADE
    // Delete session
    const { error: sessionError } = await supabase
      .from('chat_sessions')
      .delete()
      .eq('id', conversationId);

    if (sessionError) {
      logger.error('Error deleting session:', sessionError);
      return res.status(500).json({
        success: false,
        error: 'Failed to delete session',
      });
    }

    logger.info(`Conversation deleted successfully: ${conversationId}`);

    return res.status(200).json({
      success: true,
      message: 'Conversation deleted successfully',
    });
  } catch (error) {
    logger.error('Error in delete conversation route:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
});

export default router;

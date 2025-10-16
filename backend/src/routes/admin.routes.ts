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

/**
 * POST /api/admin/categories
 * Create a new category
 */
router.post('/categories', async (req: Request, res: Response) => {
  try {
    const { name, description } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        error: 'Category name is required'
      });
    }

    logger.info(`Creating new category: ${name}`);

    const { data: category, error } = await supabase
      .from('categories')
      .insert({
        name,
        description: description || null
      })
      .select()
      .single();

    if (error) {
      logger.error('Error creating category:', error);
      return res.status(500).json({
        success: false,
        error: 'Failed to create category'
      });
    }

    return res.status(201).json({
      success: true,
      data: category
    });
  } catch (error) {
    logger.error('Error in create category route:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * PUT /api/admin/categories/:id
 * Update a category
 */
router.put('/categories/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;

    const updates: any = {};
    if (name) updates.name = name;
    if (description !== undefined) updates.description = description;

    const { data: category, error } = await supabase
      .from('categories')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      logger.error('Error updating category:', error);
      return res.status(500).json({
        success: false,
        error: 'Failed to update category'
      });
    }

    return res.status(200).json({
      success: true,
      data: category
    });
  } catch (error) {
    logger.error('Error in update category route:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * DELETE /api/admin/categories/:id
 * Delete a category
 */
router.delete('/categories/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Check if category has documents
    const { count } = await supabase
      .from('documents')
      .select('*', { count: 'exact', head: true })
      .eq('category_id', id);

    if (count && count > 0) {
      return res.status(400).json({
        success: false,
        error: `Cannot delete category with ${count} document(s). Please delete or move the documents first.`
      });
    }

    const { error } = await supabase
      .from('categories')
      .delete()
      .eq('id', id);

    if (error) {
      logger.error('Error deleting category:', error);
      return res.status(500).json({
        success: false,
        error: 'Failed to delete category'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Category deleted successfully'
    });
  } catch (error) {
    logger.error('Error in delete category route:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * GET /api/admin/clients/:clientId/categories
 * Get categories accessible by a specific client
 */
router.get('/clients/:clientId/categories', async (req: Request, res: Response) => {
  try {
    const { clientId } = req.params;

    logger.info(`Fetching accessible categories for client: ${clientId}`);

    // Get all categories
    const { data: allCategories, error: categoriesError } = await supabase
      .from('categories')
      .select('id, name, description')
      .order('name');

    if (categoriesError) {
      logger.error('Error fetching categories:', categoriesError);
      return res.status(500).json({
        success: false,
        error: 'Failed to fetch categories',
      });
    }

    // Get client's specific access permissions
    const { data: accessPermissions, error: accessError } = await supabase
      .from('client_category_access')
      .select('category_id')
      .eq('client_id', clientId);

    if (accessError) {
      logger.error('Error fetching client access:', accessError);
      // If table doesn't exist, return all categories as accessible
      if (accessError.code === '42P01') {
        return res.status(200).json({
          success: true,
          data: {
            hasRestrictions: false,
            accessibleCategories: allCategories || [],
            allCategories: allCategories || [],
          },
        });
      }
      return res.status(500).json({
        success: false,
        error: 'Failed to fetch access permissions',
      });
    }

    const accessibleCategoryIds = accessPermissions?.map((a) => a.category_id) || [];
    const hasRestrictions = accessibleCategoryIds.length > 0;

    // Map categories with access status
    const categoriesWithAccess = (allCategories || []).map((cat: any) => ({
      ...cat,
      hasAccess: hasRestrictions ? accessibleCategoryIds.includes(cat.id) : true,
    }));

    return res.status(200).json({
      success: true,
      data: {
        hasRestrictions,
        accessibleCategories: hasRestrictions
          ? categoriesWithAccess.filter((c) => c.hasAccess)
          : categoriesWithAccess,
        allCategories: categoriesWithAccess,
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
 * PUT /api/admin/clients/:clientId/categories
 * Update category access for a client
 * Body: { categoryIds: string[] } - empty array = access all, populated array = restrict to those
 */
router.put('/clients/:clientId/categories', async (req: Request, res: Response) => {
  try {
    const { clientId } = req.params;
    const { categoryIds } = req.body;

    if (!Array.isArray(categoryIds)) {
      return res.status(400).json({
        success: false,
        error: 'categoryIds must be an array',
      });
    }

    logger.info(`Updating category access for client ${clientId}`);
    logger.info(`New category access: ${categoryIds.length === 0 ? 'ALL (unrestricted)' : `${categoryIds.length} categories`}`);

    // First, delete all existing permissions for this client
    const { error: deleteError } = await supabase
      .from('client_category_access')
      .delete()
      .eq('client_id', clientId);

    if (deleteError) {
      logger.error('Error deleting existing permissions:', deleteError);
      return res.status(500).json({
        success: false,
        error: 'Failed to update permissions',
      });
    }

    // If categoryIds is empty, client has access to all (no restrictions)
    if (categoryIds.length === 0) {
      logger.info('Client now has unrestricted access to all categories');
      return res.status(200).json({
        success: true,
        message: 'Client access updated - unrestricted access to all categories',
        data: {
          hasRestrictions: false,
          accessibleCategoryCount: 'all',
        },
      });
    }

    // Insert new permissions
    const permissionsToInsert = categoryIds.map((categoryId) => ({
      client_id: clientId,
      category_id: categoryId,
      granted_by: 'admin', // You can enhance this with actual admin user info
    }));

    const { error: insertError } = await supabase
      .from('client_category_access')
      .insert(permissionsToInsert);

    if (insertError) {
      logger.error('Error inserting new permissions:', insertError);
      return res.status(500).json({
        success: false,
        error: 'Failed to insert new permissions',
      });
    }

    logger.info(`Successfully updated category access for client ${clientId}`);

    return res.status(200).json({
      success: true,
      message: 'Client access updated successfully',
      data: {
        hasRestrictions: true,
        accessibleCategoryCount: categoryIds.length,
      },
    });
  } catch (error) {
    logger.error('Error in update client categories route:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
});

/**
 * GET /api/admin/category-access-summary
 * Get a summary of all clients and their category access
 */
router.get('/category-access-summary', async (_req: Request, res: Response) => {
  try {
    logger.info('Fetching category access summary');

    // Try to use the view if it exists
    const { data: summary, error } = await supabase
      .from('client_category_summary')
      .select('*');

    if (error) {
      logger.error('Error fetching summary:', error);
      // If view doesn't exist, build summary manually
      if (error.code === '42P01') {
        const { data: clients } = await supabase
          .from('clients')
          .select('id, name, email, status')
          .eq('status', 'active');

        const summaryData = await Promise.all(
          (clients || []).map(async (client: any) => {
            const { data: access } = await supabase
              .from('client_category_access')
              .select('category_id')
              .eq('client_id', client.id);

            return {
              client_id: client.id,
              client_name: client.name,
              client_email: client.email,
              restricted_category_count: access?.length || 0,
              access_level: access?.length === 0 ? 'All Categories (Unrestricted)' : `${access?.length} Categories (Restricted)`,
            };
          })
        );

        return res.status(200).json({
          success: true,
          data: summaryData,
        });
      }
      return res.status(500).json({
        success: false,
        error: 'Failed to fetch category access summary',
      });
    }

    return res.status(200).json({
      success: true,
      data: summary,
    });
  } catch (error) {
    logger.error('Error in category access summary route:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
});

export default router;

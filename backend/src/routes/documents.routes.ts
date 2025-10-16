import { Router, Request, Response } from 'express';
import multer from 'multer';
import { supabase } from '../config/database';
import { processDocument, deleteDocument } from '../services/documentProcessor.service';
import logger from '../utils/logger';

const router = Router();

// Configure multer for file uploads (store in memory)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (_req, file, cb) => {
    const allowedTypes = ['.doc', '.docx', '.txt'];
    const ext = file.originalname.toLowerCase().substring(file.originalname.lastIndexOf('.'));
    
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error(`File type not supported. Allowed types: ${allowedTypes.join(', ')}`));
    }
  }
});

/**
 * POST /api/admin/documents/upload
 * Upload and process a document
 */
router.post('/upload', upload.single('file'), async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded'
      });
    }

    const { categoryId, title } = req.body;

    if (!categoryId) {
      return res.status(400).json({
        success: false,
        error: 'Category ID is required'
      });
    }

    logger.info(`Starting document upload: ${req.file.originalname}`);

    // Process the document (parse, chunk, generate embeddings)
    const result = await processDocument(
      req.file.buffer,
      req.file.originalname,
      categoryId,
      title
    );

    if (result.success) {
      return res.status(200).json({
        success: true,
        data: {
          documentId: result.documentId,
          message: 'Document uploaded and processed successfully'
        }
      });
    } else {
      return res.status(500).json({
        success: false,
        error: result.error || 'Failed to process document'
      });
    }
  } catch (error: any) {
    logger.error('Error in document upload:', error);
    return res.status(500).json({
      success: false,
      error: error.message || 'Internal server error'
    });
  }
});

/**
 * GET /api/admin/documents
 * Get all documents with optional filtering
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const { categoryId, search, page = 1, limit = 20 } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let query = supabase
      .from('documents')
      .select(`
        id,
        title,
        file_name,
        created_at,
        categories (
          id,
          name
        )
      `, { count: 'exact' })
      .order('created_at', { ascending: false });

    // Filter by category if provided
    if (categoryId) {
      query = query.eq('category_id', categoryId);
    }

    // Search by title if provided
    if (search) {
      query = query.ilike('title', `%${search}%`);
    }

    // Pagination
    query = query.range(offset, offset + Number(limit) - 1);

    const { data: documents, error, count } = await query;

    if (error) {
      logger.error('Error fetching documents:', error);
      return res.status(500).json({
        success: false,
        error: 'Failed to fetch documents'
      });
    }

    // Get embedding counts for each document
    const documentsWithCounts = await Promise.all(
      (documents || []).map(async (doc: any) => {
        const { count: embeddingCount } = await supabase
          .from('document_embeddings')
          .select('*', { count: 'exact', head: true })
          .eq('document_id', doc.id);

        return {
          ...doc,
          embeddingCount: embeddingCount || 0
        };
      })
    );

    return res.status(200).json({
      success: true,
      data: {
        documents: documentsWithCounts,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total: count || 0,
          totalPages: Math.ceil((count || 0) / Number(limit))
        }
      }
    });
  } catch (error: any) {
    logger.error('Error in get documents:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * GET /api/admin/documents/:id
 * Get a single document with details
 */
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const { data: document, error } = await supabase
      .from('documents')
      .select(`
        *,
        categories (
          id,
          name,
          description
        )
      `)
      .eq('id', id)
      .single();

    if (error || !document) {
      return res.status(404).json({
        success: false,
        error: 'Document not found'
      });
    }

    // Get embeddings count
    const { count: embeddingCount } = await supabase
      .from('document_embeddings')
      .select('*', { count: 'exact', head: true })
      .eq('document_id', id);

    return res.status(200).json({
      success: true,
      data: {
        ...document,
        embeddingCount: embeddingCount || 0
      }
    });
  } catch (error: any) {
    logger.error('Error fetching document:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * PUT /api/admin/documents/:id
 * Update a document
 */
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { title, categoryId } = req.body;

    const updates: any = {};
    if (title) updates.title = title;
    if (categoryId) updates.category_id = categoryId;

    const { data: document, error } = await supabase
      .from('documents')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      logger.error('Error updating document:', error);
      return res.status(500).json({
        success: false,
        error: 'Failed to update document'
      });
    }

    return res.status(200).json({
      success: true,
      data: document
    });
  } catch (error: any) {
    logger.error('Error in update document:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

/**
 * DELETE /api/admin/documents/:id
 * Delete a document and its embeddings
 */
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const result = await deleteDocument(id);

    if (result.success) {
      return res.status(200).json({
        success: true,
        message: 'Document and embeddings deleted successfully'
      });
    } else {
      return res.status(500).json({
        success: false,
        error: result.error || 'Failed to delete document'
      });
    }
  } catch (error: any) {
    logger.error('Error in delete document:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

export default router;

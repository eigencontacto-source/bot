import { Router, Request, Response } from 'express';
import {
  generateChatResponse,
  createNewConversation,
  getClientConversations,
  getConversationMessages,
} from '../services/chat.service';
import { requireAuth } from '../middleware/auth.middleware';
import logger from '../utils/logger';

const router = Router();

// Apply authentication middleware to all chat routes
router.use(requireAuth);

/**
 * POST /api/chat/message
 * Send a message and get AI response
 */
router.post('/message', async (req: Request, res: Response) => {
  try {
    const { message, conversationId } = req.body;
    // Use clientId from authenticated request
    const clientId = req.clientId;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Message is required',
      });
    }

    if (!clientId) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
    }

    logger.info(`Processing chat message for client ${clientId}`);

    // Generate response
    const response = await generateChatResponse(message, clientId, {
      conversationId,
      includeHistory: true,
    });

    return res.status(200).json({
      success: true,
      data: {
        message: response.message,
        conversationId: response.conversationId,
        contexts: response.contexts.map((ctx) => ({
          documentTitle: ctx.documentTitle,
          category: ctx.category,
          similarity: ctx.similarity,
        })),
      },
    });
  } catch (error) {
    logger.error('Error in message route:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to process message',
    });
  }
});

/**
 * POST /api/chat/conversation
 * Create a new conversation
 */
router.post('/conversation', async (req: Request, res: Response) => {
  try {
    // Use clientId from authenticated request
    const clientId = req.clientId;

    if (!clientId) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
    }

    logger.info(`Creating new conversation for client ${clientId}`);

    const conversationId = await createNewConversation(clientId);

    return res.status(201).json({
      success: true,
      data: {
        conversationId,
      },
    });
  } catch (error) {
    logger.error('Error in create conversation route:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to create conversation',
    });
  }
});

/**
 * GET /api/chat/conversations/:clientId
 * Get all conversations for a client
 */
router.get('/conversations/:clientId', async (req: Request, res: Response) => {
  try {
    const { clientId } = req.params;

    if (!clientId) {
      return res.status(400).json({
        success: false,
        error: 'Client ID is required',
      });
    }

    logger.info(`Fetching conversations for client ${clientId}`);

    const conversations = await getClientConversations(clientId);

    return res.status(200).json({
      success: true,
      data: {
        conversations,
      },
    });
  } catch (error) {
    logger.error('Error in get conversations route:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch conversations',
    });
  }
});

/**
 * GET /api/chat/messages/:conversationId
 * Get all messages from a conversation
 */
router.get('/messages/:conversationId', async (req: Request, res: Response) => {
  try {
    const { conversationId } = req.params;

    if (!conversationId) {
      return res.status(400).json({
        success: false,
        error: 'Conversation ID is required',
      });
    }

    logger.info(`Fetching messages for conversation ${conversationId}`);

    const messages = await getConversationMessages(conversationId);

    return res.status(200).json({
      success: true,
      data: {
        messages,
      },
    });
  } catch (error) {
    logger.error('Error in get messages route:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch messages',
    });
  }
});

export default router;

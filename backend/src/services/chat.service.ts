import getOpenAI from '../config/openai';
import { supabase } from '../config/database';
import logger from '../utils/logger';
import { retrieveContext, formatContextForLLM, RetrievedContext } from './rag.service';

const openai = getOpenAI();

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface ChatResponse {
  message: string;
  contexts: RetrievedContext[];
  conversationId: string;
}

/**
 * System prompt for the RAG chatbot
 */
const SYSTEM_PROMPT = `You are a helpful AI assistant for an e-commerce training community. Your role is to answer questions based on the provided training materials and documentation.

Guidelines:
- Answer questions accurately based on the context provided
- If the context doesn't contain enough information, say so politely
- Be concise but thorough in your explanations
- Use a friendly, professional tone in Spanish (the training content is in Spanish)
- If asked about topics outside the training materials, politely redirect to relevant content
- Provide step-by-step guidance when appropriate
- Reference specific documents or sections when relevant

Always prioritize accuracy over speculation. If you're unsure, admit it and suggest alternatives.`;

/**
 * Create or retrieve a conversation
 */
async function getOrCreateConversation(clientId: string): Promise<string> {
  try {
    // Try to get the most recent active conversation
    const { data: existingConv, error: fetchError } = await supabase
      .from('chat_sessions')
      .select('id')
      .eq('client_id', clientId)
      .is('ended_at', null)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (!fetchError && existingConv) {
      return existingConv.id;
    }

    // Generate a unique session token
    const sessionToken = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Create a new conversation
    const { data: newConv, error: createError } = await supabase
      .from('chat_sessions')
      .insert({
        client_id: clientId,
        session_token: sessionToken,
      })
      .select('id')
      .single();

    if (createError || !newConv) {
      logger.error('Error creating conversation:', createError);
      throw new Error('Failed to create conversation');
    }

    return newConv.id;
  } catch (error) {
    logger.error('Error in getOrCreateConversation:', error);
    throw error;
  }
}

/**
 * Save a message to the database
 */
async function saveMessage(
  sessionId: string,
  message: string,
  response: string | null,
  clientId: string
): Promise<void> {
  try {
    const { error } = await supabase.from('chat_messages').insert({
      session_id: sessionId,
      client_id: clientId,
      message: message,
      response: response,
    });

    if (error) {
      logger.error('Error saving message:', error);
      throw new Error('Failed to save message');
    }
  } catch (error) {
    logger.error('Error in saveMessage:', error);
    throw error;
  }
}

/**
 * Get conversation history
 */
async function getConversationHistory(
  sessionId: string,
  limit: number = 10
): Promise<ChatMessage[]> {
  try {
    const { data: messages, error } = await supabase
      .from('chat_messages')
      .select('message, response')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true })
      .limit(limit);

    if (error) {
      logger.error('Error fetching conversation history:', error);
      return [];
    }

    // Convert to chat message format
    const chatMessages: ChatMessage[] = [];
    (messages || []).forEach((msg) => {
      chatMessages.push({
        role: 'user',
        content: msg.message,
      });
      if (msg.response) {
        chatMessages.push({
          role: 'assistant',
          content: msg.response,
        });
      }
    });

    return chatMessages;
  } catch (error) {
    logger.error('Error in getConversationHistory:', error);
    return [];
  }
}

/**
 * Generate AI response using OpenAI with RAG context
 */
export async function generateChatResponse(
  userMessage: string,
  clientId: string,
  options: {
    conversationId?: string;
    includeHistory?: boolean;
    temperature?: number;
  } = {}
): Promise<ChatResponse> {
  const {
    conversationId: providedConvId,
    includeHistory = true,
    temperature = 0.7,
  } = options;

  try {
    logger.info(`Generating chat response for client ${clientId}`);

    // Get or create conversation
    const conversationId = providedConvId || (await getOrCreateConversation(clientId));

    // Retrieve relevant context using RAG
    const ragResult = await retrieveContext(userMessage, clientId, {
      limit: 5,
      similarityThreshold: 0.7,
    });

    const formattedContext = formatContextForLLM(ragResult.contexts);

    // Get conversation history if needed
    let conversationHistory: ChatMessage[] = [];
    if (includeHistory) {
      conversationHistory = await getConversationHistory(conversationId, 10);
    }

    // Build messages for OpenAI
    const messages: ChatMessage[] = [
      {
        role: 'system',
        content: SYSTEM_PROMPT,
      },
      {
        role: 'system',
        content: `Context from knowledge base:\n${formattedContext}`,
      },
      ...conversationHistory,
      {
        role: 'user',
        content: userMessage,
      },
    ];

    // Generate response using OpenAI
    logger.info('Calling OpenAI Chat Completion API');
    const completion = await openai.chat.completions.create({
      model: 'gpt-4-turbo-preview',
      messages: messages as any,
      temperature,
      max_tokens: 1000,
    });

    const assistantMessage = completion.choices[0]?.message?.content || 'Lo siento, no pude generar una respuesta.';

    // Save message to database
    await saveMessage(conversationId, userMessage, assistantMessage, clientId);

    logger.info('Chat response generated successfully');

    return {
      message: assistantMessage,
      contexts: ragResult.contexts,
      conversationId,
    };
  } catch (error) {
    logger.error('Error in generateChatResponse:', error);
    throw error;
  }
}

/**
 * Create a new conversation
 */
export async function createNewConversation(clientId: string): Promise<string> {
  try {
    // Generate a unique session token
    const sessionToken = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const { data, error } = await supabase
      .from('chat_sessions')
      .insert({
        client_id: clientId,
        session_token: sessionToken,
      })
      .select('id')
      .single();

    if (error || !data) {
      logger.error('Error creating new conversation:', error);
      throw new Error('Failed to create conversation');
    }

    return data.id;
  } catch (error) {
    logger.error('Error in createNewConversation:', error);
    throw error;
  }
}

/**
 * Get all conversations for a client
 */
export async function getClientConversations(clientId: string): Promise<any[]> {
  try {
    const { data, error } = await supabase
      .from('chat_sessions')
      .select('id, session_token, started_at, ended_at, created_at')
      .eq('client_id', clientId)
      .order('created_at', { ascending: false });

    if (error) {
      logger.error('Error fetching client conversations:', error);
      throw new Error('Failed to fetch conversations');
    }

    return data || [];
  } catch (error) {
    logger.error('Error in getClientConversations:', error);
    throw error;
  }
}

/**
 * Get messages from a specific conversation
 */
export async function getConversationMessages(sessionId: string): Promise<any[]> {
  try {
    const { data, error } = await supabase
      .from('chat_messages')
      .select('id, message, response, created_at')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true });

    if (error) {
      logger.error('Error fetching conversation messages:', error);
      throw new Error('Failed to fetch messages');
    }

    return data || [];
  } catch (error) {
    logger.error('Error in getConversationMessages:', error);
    throw error;
  }
}

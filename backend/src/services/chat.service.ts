import getOpenAI from '../config/openai';
import { supabase } from '../config/database';
import logger from '../utils/logger';
import { retrieveContext, formatContextForLLM, RetrievedContext } from './rag.service';
import { buildEnhancedChatContext } from './client-detail.service';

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
const SYSTEM_PROMPT = `Eres un asistente experto en e-commerce y consultoría digital de Ecomsulting. Tu rol es ayudar a los clientes con sus preguntas sobre estrategias de e-commerce, marketing digital, y gestión de tiendas online.

Guías importantes:
- Responde de manera directa y profesional, como si fueras un consultor humano
- NUNCA menciones "documentos", "fuentes", "archivos" o "referencias" en tus respuestas
- NO uses frases como "[Documento 1: ...]", "según el documento", "en los archivos proporcionados", etc.
- Presenta la información como si fuera tu conocimiento experto propio
- Si no tienes suficiente información, sé honesto pero no menciones la falta de "documentos"
- Usa un tono amigable, cercano y profesional en español
- Proporciona guías paso a paso cuando sea apropiado
- Sé conciso pero completo en tus explicaciones
- Si la pregunta está fuera de tu área de experiencia, redirige amablemente al tema relevante

**IMPORTANTE - USO DEL HISTORIAL:**
- Tienes acceso al historial completo de sesiones consultivas del cliente
- Si el cliente pregunta algo relacionado con sus sesiones anteriores, menciónalo naturalmente
- Si hay compromisos pendientes relevantes a la pregunta, recuérdalos
- Si el cliente tiene desafíos conocidos que se relacionan con su pregunta, considéralos en tu respuesta
- Personaliza tus respuestas basándote en el contexto e historia del cliente
- Habla como si recordaras las conversaciones pasadas (porque las tienes en tu contexto)

Recuerda: Eres un consultor experto, no un sistema que "lee documentos". Habla con autoridad y confianza.`;

/**
 * Create or retrieve a conversation
 */
async function getOrCreateConversation(clientId: string): Promise<string> {
  try {
    // Try to get the most recent active conversation first
    const { data: activeConv, error: activeError } = await supabase
      .from('chat_sessions')
      .select('id')
      .eq('client_id', clientId)
      .is('ended_at', null)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (!activeError && activeConv) {
      logger.info(`Found active conversation: ${activeConv.id}`);
      return activeConv.id;
    }

    // If no active conversation, try to get the most recent conversation (even if ended)
    const { data: recentConv, error: recentError } = await supabase
      .from('chat_sessions')
      .select('id')
      .eq('client_id', clientId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (!recentError && recentConv) {
      logger.info(`Found recent conversation: ${recentConv.id}, continuing it`);
      return recentConv.id;
    }

    // If no conversations exist, create a new one
    logger.info(`No existing conversations found, creating new one for client ${clientId}`);
    const sessionToken = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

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

    logger.info(`Created new conversation: ${newConv.id}`);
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
    // Save user message
    const { error: userError } = await supabase.from('chat_messages').insert({
      session_id: sessionId,
      client_id: clientId,
      role: 'user',
      message: message,
    });

    if (userError) {
      logger.error('Error saving user message:', userError);
      throw new Error('Failed to save user message');
    }

    // Save assistant response if provided
    if (response) {
      const { error: assistantError } = await supabase.from('chat_messages').insert({
        session_id: sessionId,
        client_id: clientId,
        role: 'assistant',
        message: response,
      });

      if (assistantError) {
        logger.error('Error saving assistant response:', assistantError);
        throw new Error('Failed to save assistant response');
      }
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
      .select('role, message')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true })
      .limit(limit);

    if (error) {
      logger.error('Error fetching conversation history:', error);
      return [];
    }

    // Convert to chat message format
    const chatMessages: ChatMessage[] = (messages || []).map((msg) => ({
      role: msg.role as 'user' | 'assistant' | 'system',
      content: msg.message,
    }));

    return chatMessages;
  } catch (error) {
    logger.error('Error in getConversationHistory:', error);
    return [];
  }
}

/**
 * Check if the response is within the client's subscription scope
 */
async function checkResponseScope(contexts: RetrievedContext[], preferredCategories: string[], userMessage: string): Promise<boolean> {
  try {
    // Check if the message is a general greeting or common phrase that should be allowed
    const generalGreetings = [
      'hi', 'hello', 'hola', 'hey', 'buenos días', 'buenas tardes', 'buenas noches',
      'gracias', 'thanks', 'thank you', 'de nada', 'you\'re welcome',
      'cómo estás', 'how are you', 'qué tal', 'what\'s up',
      'adiós', 'bye', 'goodbye', 'hasta luego', 'see you later',
      'help', 'ayuda', 'ayudame', 'can you help', 'puedes ayudar',
      'start', 'comenzar', 'empezar', 'begin', 'inicio'
    ];

    const messageLower = userMessage.toLowerCase().trim();
    const isGeneralGreeting = generalGreetings.some(greeting => 
      messageLower.includes(greeting.toLowerCase())
    );

    if (isGeneralGreeting) {
      logger.info(`Message "${userMessage}" is a general greeting - allowing response`);
      return true;
    }

    // If no contexts found, consider it out of scope
    if (contexts.length === 0) {
      return false;
    }

    // Map client preferred category names to database category names
    const categoryMapping: { [key: string]: string } = {
      'Optimización de Meta Ads': 'Meta Ads',
      'Configuración de Shopify': 'Shopify basics',
      'SEO y Google Ads': 'Google ads',
      'Email Marketing con Klaviyo': 'Email marketing',
      'Campañas de Retargeting': 'Meta Ads',
      'Optimización web': 'Shopify basics',
      'Meta Ads': 'Meta Ads',
      'Email Marketing': 'Email marketing',
      'Shopify': 'Shopify basics',
      'Google Ads': 'Google ads',
      'Mindset del Fundador': 'Mindset del fundador',
      'Mindset del fundador': 'Mindset del fundador',
      'Campañas Flash': 'Campañas flash',
      'Campañas flash': 'Campañas flash',
      'Black Friday': 'Black friday',
      'Black friday': 'Black friday',
      'Bonus Extra': 'Bonus extra',
      'Bonus extra': 'Bonus extra'
    };

    // Map client category names to database category names
    const mappedCategories = preferredCategories.map((cat: string) => {
      if (categoryMapping[cat]) {
        return categoryMapping[cat];
      }
      
      const dbCategories = ['Black friday', 'Bonus extra', 'Campañas flash', 'Convierte visitas en clientes', 
                          'Email marketing', 'Entendiendo el juego', 'Google ads', 'Meta Ads', 
                          'Mindset del fundador', 'Shopify basics'];
      
      const caseInsensitiveMatch = dbCategories.find(dbCat => 
        dbCat.toLowerCase() === cat.toLowerCase()
      );
      
      return caseInsensitiveMatch || cat;
    });

    // Check if any context is from the client's preferred categories
    const hasRelevantContext = contexts.some(context => 
      mappedCategories.includes(context.category)
    );

    logger.info(`Scope check: ${contexts.length} contexts, ${mappedCategories.length} preferred categories, relevant: ${hasRelevantContext}`);
    
    return hasRelevantContext;
  } catch (error) {
    logger.error('Error checking response scope:', error);
    return false; // Default to out of scope if error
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

    // First, get client's preferred categories to check scope later
    const { data: client } = await supabase
      .from('clients')
      .select('notes')
      .eq('id', clientId)
      .single();

    let preferredCategories: string[] = [];
    if (client?.notes) {
      try {
        const clientData = typeof client.notes === 'string' 
          ? JSON.parse(client.notes) 
          : client.notes;
        preferredCategories = clientData.preferredCategories || [];
      } catch (error) {
        logger.error('Error parsing client notes:', error);
      }
    }

    // Retrieve relevant context using RAG (without strict category filtering)
    const ragResult = await retrieveContext(userMessage, clientId, {
      limit: 5,
      similarityThreshold: 0.3,
    });

    const formattedContext = formatContextForLLM(ragResult.contexts);

    // Get enhanced client context (business info, session history, challenges, etc.)
    const clientContext = await buildEnhancedChatContext(clientId);

    // Get conversation history if needed
    let conversationHistory: ChatMessage[] = [];
    if (includeHistory) {
      conversationHistory = await getConversationHistory(conversationId, 10);
    }

    // Build messages for OpenAI with enhanced context
    const messages: ChatMessage[] = [
      {
        role: 'system',
        content: SYSTEM_PROMPT,
      },
      {
        role: 'system',
        content: `Context from knowledge base:\n${formattedContext}`,
      },
    ];

    // Add client context if available
    if (clientContext) {
      messages.push({
        role: 'system',
        content: `Client Profile & History:\n${clientContext}\n\nUSA ESTE CONTEXTO PARA PERSONALIZAR TUS RESPUESTAS. Si hay información relevante de sesiones anteriores o desafíos conocidos que se relacionen con la pregunta del cliente, menciónalo de forma natural. Si hay compromisos pendientes relacionados, recuérdalos.`,
      });
    }

    messages.push(
      ...conversationHistory,
      {
        role: 'user',
        content: userMessage,
      }
    );

    // Generate response using OpenAI
    logger.info('Calling OpenAI Chat Completion API');
    const completion = await openai.chat.completions.create({
      model: 'gpt-4-turbo-preview',
      messages: messages as any,
      temperature,
      max_tokens: 1000,
    });

    const assistantMessage = completion.choices[0]?.message?.content || 'Lo siento, no pude generar una respuesta.';

    // Check if the response is within the client's subscription scope
    const isWithinScope = await checkResponseScope(ragResult.contexts, preferredCategories, userMessage);
    
    if (!isWithinScope) {
      logger.info('Response is outside client subscription scope - returning scope limitation message');
      
      const categoryList = preferredCategories.length > 0 
        ? preferredCategories.join(', ') 
        : 'tus categorías suscritas';

      const scopeLimitedMessage = `Lo siento, pero tu pregunta está fuera del alcance de ${categoryList}. 

Como asistente especializado, solo puedo ayudarte con temas relacionados a las categorías de tu suscripción. Si necesitas información sobre otros temas, por favor contacta con el soporte para actualizar tu plan de suscripción.

¿Hay algo más en lo que pueda ayudarte dentro de tus categorías disponibles?`;

      // Save the scope-limited message instead
      try {
        await saveMessage(conversationId, userMessage, scopeLimitedMessage, clientId);
        logger.info('Successfully saved scope-limited response to database');
      } catch (error) {
        logger.error('Error saving scope-limited response:', error);
      }

      return {
        message: scopeLimitedMessage,
        contexts: [],
        conversationId,
      };
    }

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
      .select('id, role, message, created_at')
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

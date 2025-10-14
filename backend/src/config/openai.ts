import OpenAI from 'openai';
import { config } from './env';
import { logger } from '../utils/logger';

// OpenAI client instance
let openaiClient: OpenAI | null = null;

/**
 * Initialize OpenAI client
 */
export const initializeOpenAI = (): OpenAI => {
  if (openaiClient) {
    return openaiClient;
  }

  try {
    logger.info('Initializing OpenAI client...');
    
    openaiClient = new OpenAI({
      apiKey: config.openai.apiKey,
    });

    logger.info('✅ OpenAI client initialized successfully');
    return openaiClient;
  } catch (error) {
    logger.error('❌ Failed to initialize OpenAI client:', error);
    throw new Error('OpenAI initialization failed');
  }
};

/**
 * Get OpenAI client instance
 */
export const getOpenAI = (): OpenAI => {
  if (!openaiClient) {
    return initializeOpenAI();
  }
  return openaiClient;
};

/**
 * Test OpenAI connection
 */
export const testOpenAIConnection = async (): Promise<boolean> => {
  try {
    logger.info('Testing OpenAI connection...');
    const client = getOpenAI();
    
    // Try a simple completion to test the API key
    const response = await client.chat.completions.create({
      model: config.openai.chatModel,
      messages: [{ role: 'user', content: 'Hello' }],
      max_tokens: 5,
    });

    if (response.choices && response.choices.length > 0) {
      logger.info('✅ OpenAI connection successful');
      return true;
    }

    logger.warn('⚠️ OpenAI connection test returned unexpected response');
    return false;
  } catch (error) {
    logger.error('❌ OpenAI connection test failed:', error);
    return false;
  }
};

export default getOpenAI;

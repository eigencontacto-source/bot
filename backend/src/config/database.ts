import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { config } from './env';
import { logger } from '../utils/logger';

// Database types - using any to avoid TypeScript inference issues
export type Database = any;

// Supabase client instance
let supabaseClient: SupabaseClient<Database> | null = null;

/**
 * Initialize Supabase client
 */
export const initializeDatabase = (): SupabaseClient<Database> => {
  if (supabaseClient) {
    return supabaseClient;
  }

  try {
    logger.info('Initializing Supabase client...');
    
    supabaseClient = createClient<Database>(
      config.supabase.url,
      config.supabase.serviceKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    logger.info('✅ Supabase client initialized successfully');
    return supabaseClient;
  } catch (error) {
    logger.error('❌ Failed to initialize Supabase client:', error);
    throw new Error('Database initialization failed');
  }
};

/**
 * Get Supabase client instance
 */
export const getDatabase = (): SupabaseClient<Database> => {
  if (!supabaseClient) {
    return initializeDatabase();
  }
  return supabaseClient;
};

/**
 * Test database connection
 */
export const testDatabaseConnection = async (): Promise<boolean> => {
  try {
    logger.info('Testing database connection...');
    const db = getDatabase();
    
    // Try to fetch one category to test connection
    const { error } = await db
      .from('categories')
      .select('id')
      .limit(1);

    if (error) {
      logger.error('❌ Database connection test failed:', error.message);
      return false;
    }

    logger.info('✅ Database connection successful');
    return true;
  } catch (error) {
    logger.error('❌ Database connection test error:', error);
    return false;
  }
};

// Export named instance for convenience
export const supabase = getDatabase();

export default getDatabase;

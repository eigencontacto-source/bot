import dotenv from 'dotenv';
import path from 'path';
import { z } from 'zod';

// Load environment variables from root .env file
dotenv.config({ path: path.join(__dirname, '..', '..', '..', '.env') });

// Environment variable schema validation
const envSchema = z.object({
  // Supabase
  SUPABASE_URL: z.string().url('Invalid Supabase URL'),
  SUPABASE_ANON_KEY: z.string().min(1, 'Supabase anon key is required'),
  SUPABASE_SERVICE_KEY: z.string().min(1, 'Supabase service key is required'),

  // OpenAI
  OPENAI_API_KEY: z.string().min(1, 'OpenAI API key is required'),
  OPENAI_CHAT_MODEL: z.string().default('gpt-4-turbo-preview'),
  OPENAI_EMBEDDING_MODEL: z.string().default('text-embedding-ada-002'),

  // Server
  PORT: z.string().default('3000').transform(Number),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  BACKEND_URL: z.string().url().default('http://localhost:3000'),
  FRONTEND_URL: z.string().url().default('http://localhost:5173'),

  // Security
  JWT_SECRET: z.string().min(32, 'JWT secret must be at least 32 characters'),
  SESSION_EXPIRY: z.string().default('86400').transform(Number),

  // RAG Configuration
  RAG_CONTEXT_LIMIT: z.string().default('5').transform(Number),
  RAG_SIMILARITY_THRESHOLD: z.string().default('0.7').transform(Number),
  RAG_MAX_CONTEXT_TOKENS: z.string().default('3000').transform(Number),

  // Document Processing
  CHUNK_SIZE: z.string().default('800').transform(Number),
  CHUNK_OVERLAP: z.string().default('100').transform(Number),
  DOCUMENTS_PATH: z.string().default('./database'),

  // Rate Limiting
  RATE_LIMIT_MAX_REQUESTS: z.string().default('60').transform(Number),
  RATE_LIMIT_WINDOW_MINUTES: z.string().default('1').transform(Number),

  // Logging
  LOG_LEVEL: z.enum(['error', 'warn', 'info', 'debug']).default('info'),
  DEBUG_MODE: z.string().default('false').transform(val => val === 'true'),

  // Database Seeding
  AUTO_SEED_DATABASE: z.string().default('false').transform(val => val === 'true'),
  EMBEDDING_BATCH_SIZE: z.string().default('10').transform(Number),
});

// Parse and validate environment variables
let env: z.infer<typeof envSchema>;

try {
  env = envSchema.parse(process.env);
} catch (error) {
  if (error instanceof z.ZodError) {
    console.error('❌ Environment validation failed:');
    error.errors.forEach(err => {
      console.error(`  - ${err.path.join('.')}: ${err.message}`);
    });
    process.exit(1);
  }
  throw error;
}

// Export validated configuration
export const config = {
  supabase: {
    url: env.SUPABASE_URL,
    anonKey: env.SUPABASE_ANON_KEY,
    serviceKey: env.SUPABASE_SERVICE_KEY,
  },
  openai: {
    apiKey: env.OPENAI_API_KEY,
    chatModel: env.OPENAI_CHAT_MODEL,
    embeddingModel: env.OPENAI_EMBEDDING_MODEL,
  },
  server: {
    port: env.PORT,
    nodeEnv: env.NODE_ENV,
    backendUrl: env.BACKEND_URL,
    frontendUrl: env.FRONTEND_URL,
  },
  security: {
    jwtSecret: env.JWT_SECRET,
    sessionExpiry: env.SESSION_EXPIRY,
  },
  rag: {
    contextLimit: env.RAG_CONTEXT_LIMIT,
    similarityThreshold: env.RAG_SIMILARITY_THRESHOLD,
    maxContextTokens: env.RAG_MAX_CONTEXT_TOKENS,
  },
  documents: {
    chunkSize: env.CHUNK_SIZE,
    chunkOverlap: env.CHUNK_OVERLAP,
    documentsPath: env.DOCUMENTS_PATH,
  },
  rateLimit: {
    maxRequests: env.RATE_LIMIT_MAX_REQUESTS,
    windowMinutes: env.RATE_LIMIT_WINDOW_MINUTES,
  },
  logging: {
    level: env.LOG_LEVEL,
    debugMode: env.DEBUG_MODE,
  },
  seeding: {
    autoSeed: env.AUTO_SEED_DATABASE,
    batchSize: env.EMBEDDING_BATCH_SIZE,
  },
} as const;

// Helper to check if we're in production
export const isProduction = () => config.server.nodeEnv === 'production';
export const isDevelopment = () => config.server.nodeEnv === 'development';
export const isTest = () => config.server.nodeEnv === 'test';

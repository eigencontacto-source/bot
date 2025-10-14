import { supabase } from '../config/database';
import getOpenAI from '../config/openai';
import logger from '../utils/logger';

const openai = getOpenAI();

export interface RetrievedContext {
  content: string;
  documentTitle: string;
  category: string;
  similarity: number;
}

export interface RAGResult {
  contexts: RetrievedContext[];
  query: string;
}

/**
 * Generate embedding for a query using OpenAI
 */
export async function generateQueryEmbedding(query: string): Promise<number[]> {
  try {
    logger.info('Generating embedding for query');
    
    const response = await openai.embeddings.create({
      model: 'text-embedding-ada-002',
      input: query,
    });

    return response.data[0].embedding;
  } catch (error) {
    logger.error('Error generating query embedding:', error);
    throw new Error('Failed to generate query embedding');
  }
}

/**
 * Search for relevant document chunks using vector similarity
 */
export async function searchRelevantDocuments(
  query: string,
  clientId: string,
  limit: number = 5,
  similarityThreshold: number = 0.7
): Promise<RetrievedContext[]> {
  try {
    logger.info(`Searching documents for client ${clientId}`);

    // Generate embedding for the query
    const queryEmbedding = await generateQueryEmbedding(query);

    // For now, allow access to all categories since accessible_categories field doesn't exist
    // In the future, you can add a separate table for client-category permissions
    logger.info('Fetching all categories (no restrictions)');
    
    // Get all category IDs
    const { data: categories, error: categoryError } = await supabase
      .from('categories')
      .select('id');

    if (categoryError) {
      logger.error('Error fetching categories:', categoryError);
      throw new Error('Failed to fetch categories');
    }

    const categoryIds = categories?.map((cat) => cat.id) || [];

    if (categoryIds.length === 0) {
      logger.warn('No categories found in database');
      return [];
    }

    // Perform vector similarity search using Supabase RPC function
    const { data: results, error: searchError } = await supabase.rpc(
      'search_documents',
      {
        query_embedding: queryEmbedding,
        match_threshold: similarityThreshold,
        match_count: limit,
      }
    );

    if (searchError) {
      logger.error('Error performing vector search:', searchError);
      logger.error('Search error details:', JSON.stringify(searchError));
      
      // If the function doesn't exist, return empty results for now
      if (searchError.message?.includes('function') || searchError.code === '42883') {
        logger.warn('search_documents function not found - returning empty results');
        logger.warn('Please run the database_schema.sql file to create the function');
        return [];
      }
      
      throw new Error('Failed to search documents');
    }

    if (!results || results.length === 0) {
      logger.info('No relevant documents found');
      return [];
    }

    // Transform results - handle both 'content' and 'chunk_text' field names
    const contexts: RetrievedContext[] = results.map((result: any) => ({
      content: result.chunk_text || result.content || '',
      documentTitle: result.metadata?.document_title || result.document_title || 'Unknown',
      category: result.metadata?.category || result.category_name || 'Unknown',
      similarity: result.similarity || 0,
    }));

    logger.info(`Found ${contexts.length} relevant document chunks`);
    return contexts;
  } catch (error) {
    logger.error('Error in searchRelevantDocuments:', error);
    throw error;
  }
}

/**
 * Format retrieved contexts into a single string for the LLM
 */
export function formatContextForLLM(contexts: RetrievedContext[]): string {
  if (contexts.length === 0) {
    return 'No relevant information found in the knowledge base.';
  }

  const formattedContexts = contexts.map((ctx, index) => {
    return `
[Document ${index + 1}: ${ctx.documentTitle} - ${ctx.category}]
${ctx.content}
`;
  });

  return formattedContexts.join('\n---\n');
}

/**
 * Main RAG retrieval function
 */
export async function retrieveContext(
  query: string,
  clientId: string,
  options: {
    limit?: number;
    similarityThreshold?: number;
  } = {}
): Promise<RAGResult> {
  const { limit = 5, similarityThreshold = 0.7 } = options;

  try {
    const contexts = await searchRelevantDocuments(
      query,
      clientId,
      limit,
      similarityThreshold
    );

    return {
      contexts,
      query,
    };
  } catch (error) {
    logger.error('Error in retrieveContext:', error);
    throw error;
  }
}

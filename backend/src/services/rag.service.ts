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

    // For now, get all documents without strict category filtering
    // We'll check scope after getting the OpenAI response
    logger.info('Searching all documents for initial context retrieval');
    
    let categoryIds: string[] = [];
    
    // Get all categories for broad search
    const { data: allCategories, error: categoryError } = await supabase
      .from('categories')
      .select('id');

    if (categoryError) {
      logger.error('Error fetching categories:', categoryError);
      throw new Error('Failed to fetch categories');
    }

    categoryIds = allCategories?.map((c) => c.id) || [];
    logger.info(`Searching across all ${categoryIds.length} categories for initial context`);

    // Perform vector similarity search using Supabase RPC function
    const { data: results, error: searchError } = await supabase.rpc(
      'search_documents',
      {
        query_embedding: queryEmbedding,
        match_threshold: similarityThreshold,
        match_count: limit * 2, // Get more results to filter by category
      }
    );

    if (searchError) {
      logger.error('Error performing vector search:', searchError);
      logger.error('Search error details:', JSON.stringify(searchError));
      
      // If the function doesn't exist or there's a connection issue, return empty results
      if (searchError.message?.includes('function') || 
          searchError.code === '42883' || 
          searchError.message?.includes('502') ||
          searchError.message?.includes('Bad Gateway')) {
        logger.warn('search_documents function not found or connection issue - returning empty results');
        logger.warn('Please ensure the complete_supabase_setup.sql has been executed');
        return [];
      }
      
      throw new Error('Failed to search documents');
    }

    if (!results || results.length === 0) {
      logger.info('No relevant documents found');
      return [];
    }

    // For now, return all results without category filtering
    // Category filtering will be done after OpenAI response generation
    const filteredResults = results.slice(0, limit);

    logger.info(`Returning ${filteredResults.length} results for OpenAI processing`);

    // Transform results - handle both 'content' and 'chunk_text' field names
    const contexts: RetrievedContext[] = filteredResults.map((result: any) => ({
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
 * Note: We don't mention document titles or sources - just provide the content
 */
export function formatContextForLLM(contexts: RetrievedContext[]): string {
  if (contexts.length === 0) {
    return 'No hay información relevante disponible para esta consulta.';
  }

  // Simply concatenate the content without mentioning sources
  const formattedContexts = contexts.map((ctx) => ctx.content.trim());

  return formattedContexts.join('\n\n');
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

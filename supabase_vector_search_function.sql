-- ============================================
-- Vector Similarity Search Function
-- ============================================
-- This function performs vector similarity search on document embeddings
-- using cosine similarity to find the most relevant chunks

-- First, enable the pgvector extension if not already enabled
-- You may need to run this as a superuser or in the Supabase dashboard
-- CREATE EXTENSION IF NOT EXISTS vector;

-- Drop the existing function if it exists (to allow changing return type)
DROP FUNCTION IF EXISTS search_documents(vector, double precision, integer);
DROP FUNCTION IF EXISTS search_documents(vector, float, integer);
DROP FUNCTION IF EXISTS search_documents;

-- Create the search_documents function
CREATE OR REPLACE FUNCTION search_documents(
  query_embedding vector(1536),  -- OpenAI ada-002 embeddings are 1536 dimensions
  match_threshold float DEFAULT 0.7,  -- Minimum similarity score (0-1)
  match_count int DEFAULT 5  -- Number of results to return
)
RETURNS TABLE (
  id uuid,
  document_id uuid,
  chunk_text text,
  chunk_index integer,
  metadata jsonb,
  similarity float
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    document_embeddings.id,
    document_embeddings.document_id,
    document_embeddings.chunk_text,
    document_embeddings.chunk_index,
    document_embeddings.metadata,
    -- Calculate cosine similarity: 1 - cosine_distance
    1 - (document_embeddings.embedding <=> query_embedding) AS similarity
  FROM document_embeddings
  WHERE 1 - (document_embeddings.embedding <=> query_embedding) > match_threshold
  ORDER BY document_embeddings.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION search_documents(vector(1536), float, int) TO authenticated;
GRANT EXECUTE ON FUNCTION search_documents(vector(1536), float, int) TO service_role;

-- Example usage (for testing):
-- 
-- To test the function after creating it, you would first need to:
-- 1. Generate an embedding for a test query using OpenAI
-- 2. Call the function with that embedding
--
-- Example:
-- SELECT * FROM search_documents(
--   '[0.1, 0.2, 0.3, ...]'::vector(1536),  -- Your query embedding
--   0.7,  -- Similarity threshold
--   5     -- Number of results
-- );

-- =====================================================
-- VECTOR SIMILARITY SEARCH FUNCTION FOR SUPABASE
-- =====================================================
-- This function performs vector similarity search using pgvector
-- It filters results by category and returns the most relevant document chunks
-- 
-- To run this: Execute in your Supabase SQL editor
-- =====================================================

CREATE OR REPLACE FUNCTION match_documents(
  query_embedding vector(1536),
  match_threshold float DEFAULT 0.7,
  match_count int DEFAULT 5,
  filter_category_ids uuid[] DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  document_id uuid,
  content text,
  document_title text,
  category_name text,
  similarity float
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    de.id,
    de.document_id,
    de.content,
    d.title AS document_title,
    c.name AS category_name,
    1 - (de.embedding <=> query_embedding) AS similarity
  FROM
    document_embeddings de
  JOIN
    documents d ON de.document_id = d.id
  JOIN
    categories c ON d.category_id = c.id
  WHERE
    (filter_category_ids IS NULL OR d.category_id = ANY(filter_category_ids))
    AND 1 - (de.embedding <=> query_embedding) > match_threshold
  ORDER BY
    de.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;

-- =====================================================
-- EXAMPLE USAGE
-- =====================================================
-- 
-- SELECT * FROM match_documents(
--   query_embedding := '[0.1, 0.2, ..., 0.5]'::vector(1536),
--   match_threshold := 0.7,
--   match_count := 5,
--   filter_category_ids := ARRAY['category-uuid-1', 'category-uuid-2']::uuid[]
-- );
-- 
-- =====================================================

-- =====================================================
-- DISABLE ROW LEVEL SECURITY FOR SEEDING
-- =====================================================
-- Run this in Supabase SQL Editor to allow seeding scripts
-- =====================================================

-- Disable RLS on all tables needed for seeding
ALTER TABLE categories DISABLE ROW LEVEL SECURITY;
ALTER TABLE documents DISABLE ROW LEVEL SECURITY;
ALTER TABLE document_embeddings DISABLE ROW LEVEL SECURITY;
ALTER TABLE clients DISABLE ROW LEVEL SECURITY;
ALTER TABLE meetings DISABLE ROW LEVEL SECURITY;
ALTER TABLE client_progress DISABLE ROW LEVEL SECURITY;
ALTER TABLE chat_sessions DISABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages DISABLE ROW LEVEL SECURITY;

-- Verify RLS is disabled
SELECT 
    schemaname,
    tablename,
    rowsecurity
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename IN (
    'categories', 
    'documents', 
    'document_embeddings', 
    'clients', 
    'meetings', 
    'client_progress', 
    'chat_sessions', 
    'chat_messages'
)
ORDER BY tablename;

-- Success message
DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '✅ ============================================';
  RAISE NOTICE '✅ RLS DISABLED SUCCESSFULLY!';
  RAISE NOTICE '✅ ============================================';
  RAISE NOTICE '';
  RAISE NOTICE '🎯 You can now run the seeding script:';
  RAISE NOTICE '   npm run seed';
  RAISE NOTICE '';
END $$;

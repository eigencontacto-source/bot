-- =====================================================
-- COMPLETE SUPABASE DATABASE SETUP
-- AI Role-Based Chatbot for Ecomsulting
-- =====================================================
-- This script will:
-- 1. Create all necessary extensions
-- 2. Create all tables with proper relationships
-- 3. Create indexes for performance
-- 4. Create functions and triggers
-- 5. Import all 31 clients with their session data
-- 6. Set up chat logging system
-- =====================================================
-- IMPORTANT: Run this entire script in Supabase SQL Editor
-- =====================================================

-- =====================================================
-- STEP 1: ENABLE EXTENSIONS
-- =====================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enable pgvector extension for embeddings
CREATE EXTENSION IF NOT EXISTS vector;

-- =====================================================
-- STEP 2: CREATE TABLES
-- =====================================================

-- CATEGORIES TABLE
CREATE TABLE IF NOT EXISTS categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    display_order INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- DOCUMENTS TABLE
CREATE TABLE IF NOT EXISTS documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    title VARCHAR(500) NOT NULL,
    content TEXT NOT NULL,
    order_number INTEGER,
    file_name VARCHAR(500),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- DOCUMENT EMBEDDINGS TABLE
CREATE TABLE IF NOT EXISTS document_embeddings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    chunk_text TEXT NOT NULL,
    embedding VECTOR(1536),
    chunk_index INTEGER NOT NULL,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- CLIENTS TABLE (Enhanced with authentication)
CREATE TABLE IF NOT EXISTS clients (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    name VARCHAR(255),
    email VARCHAR(255) UNIQUE,
    phone VARCHAR(50),
    client_identifier VARCHAR(255) UNIQUE,
    enrollment_date DATE,
    status VARCHAR(50) DEFAULT 'active',
    notes JSONB,
    last_login TIMESTAMP WITH TIME ZONE,
    login_attempts INTEGER DEFAULT 0,
    locked_until TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- MEETINGS TABLE
CREATE TABLE IF NOT EXISTS meetings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    meeting_date TIMESTAMP WITH TIME ZONE NOT NULL,
    title VARCHAR(500),
    summary TEXT,
    notes TEXT,
    action_items JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- CLIENT PROGRESS TABLE
CREATE TABLE IF NOT EXISTS client_progress (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
    document_id UUID REFERENCES documents(id) ON DELETE SET NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'not_started',
    notes TEXT,
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(client_id, document_id)
);

-- CHAT SESSIONS TABLE
CREATE TABLE IF NOT EXISTS chat_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
    session_token VARCHAR(500) UNIQUE NOT NULL,
    started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    ended_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- CHAT MESSAGES TABLE (Enhanced for better logging)
CREATE TABLE IF NOT EXISTS chat_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
    client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
    message TEXT NOT NULL,
    context_used JSONB,
    tokens_used INTEGER,
    response_time_ms INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- STEP 3: CREATE INDEXES
-- =====================================================

-- Categories indexes
CREATE INDEX IF NOT EXISTS idx_categories_name ON categories(name);

-- Documents indexes
CREATE INDEX IF NOT EXISTS idx_documents_category ON documents(category_id);
CREATE INDEX IF NOT EXISTS idx_documents_order ON documents(category_id, order_number);

-- Document embeddings indexes
CREATE INDEX IF NOT EXISTS idx_embeddings_document ON document_embeddings(document_id);
CREATE INDEX IF NOT EXISTS idx_embeddings_vector ON document_embeddings USING ivfflat (embedding vector_cosine_ops);

-- Clients indexes
CREATE INDEX IF NOT EXISTS idx_clients_username ON clients(username);
CREATE INDEX IF NOT EXISTS idx_clients_email ON clients(email);
CREATE INDEX IF NOT EXISTS idx_clients_identifier ON clients(client_identifier);
CREATE INDEX IF NOT EXISTS idx_clients_status ON clients(status);

-- Meetings indexes
CREATE INDEX IF NOT EXISTS idx_meetings_client ON meetings(client_id);
CREATE INDEX IF NOT EXISTS idx_meetings_date ON meetings(meeting_date DESC);

-- Client progress indexes
CREATE INDEX IF NOT EXISTS idx_progress_client ON client_progress(client_id);
CREATE INDEX IF NOT EXISTS idx_progress_status ON client_progress(client_id, status);

-- Chat sessions indexes
CREATE INDEX IF NOT EXISTS idx_sessions_client ON chat_sessions(client_id);
CREATE INDEX IF NOT EXISTS idx_sessions_token ON chat_sessions(session_token);
CREATE INDEX IF NOT EXISTS idx_sessions_started ON chat_sessions(started_at DESC);

-- Chat messages indexes
CREATE INDEX IF NOT EXISTS idx_messages_session ON chat_messages(session_id);
CREATE INDEX IF NOT EXISTS idx_messages_client ON chat_messages(client_id);
CREATE INDEX IF NOT EXISTS idx_messages_created ON chat_messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_role ON chat_messages(role);

-- =====================================================
-- STEP 4: CREATE FUNCTIONS AND TRIGGERS
-- =====================================================

-- Function to update updated_at timestamp automatically
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply triggers
DROP TRIGGER IF EXISTS update_categories_updated_at ON categories;
CREATE TRIGGER update_categories_updated_at BEFORE UPDATE ON categories
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_documents_updated_at ON documents;
CREATE TRIGGER update_documents_updated_at BEFORE UPDATE ON documents
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_clients_updated_at ON clients;
CREATE TRIGGER update_clients_updated_at BEFORE UPDATE ON clients
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_meetings_updated_at ON meetings;
CREATE TRIGGER update_meetings_updated_at BEFORE UPDATE ON meetings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_client_progress_updated_at ON client_progress;
CREATE TRIGGER update_client_progress_updated_at BEFORE UPDATE ON client_progress
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Drop existing functions if they exist (to avoid conflicts)
DROP FUNCTION IF EXISTS search_documents(VECTOR, FLOAT, INT);
DROP FUNCTION IF EXISTS get_client_stats(UUID);
DROP FUNCTION IF EXISTS get_recent_chat_history(UUID, INT);

-- Vector similarity search function
CREATE FUNCTION search_documents(
    query_embedding VECTOR(1536),
    match_threshold FLOAT DEFAULT 0.7,
    match_count INT DEFAULT 5
)
RETURNS TABLE (
    id UUID,
    document_id UUID,
    chunk_text TEXT,
    similarity FLOAT,
    metadata JSONB
)
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    SELECT
        document_embeddings.id,
        document_embeddings.document_id,
        document_embeddings.chunk_text,
        1 - (document_embeddings.embedding <=> query_embedding) AS similarity,
        document_embeddings.metadata
    FROM document_embeddings
    WHERE 1 - (document_embeddings.embedding <=> query_embedding) > match_threshold
    ORDER BY document_embeddings.embedding <=> query_embedding
    LIMIT match_count;
END;
$$;

-- Get client statistics function
CREATE FUNCTION get_client_stats(client_uuid UUID)
RETURNS JSON
LANGUAGE plpgsql
AS $$
DECLARE
    result JSON;
BEGIN
    SELECT json_build_object(
        'total_meetings', (SELECT COUNT(*) FROM meetings WHERE client_id = client_uuid),
        'last_meeting', (SELECT MAX(meeting_date) FROM meetings WHERE client_id = client_uuid),
        'documents_completed', (SELECT COUNT(*) FROM client_progress WHERE client_id = client_uuid AND status = 'completed'),
        'documents_in_progress', (SELECT COUNT(*) FROM client_progress WHERE client_id = client_uuid AND status = 'in_progress'),
        'chat_sessions', (SELECT COUNT(*) FROM chat_sessions WHERE client_id = client_uuid),
        'total_messages', (SELECT COUNT(*) FROM chat_messages WHERE client_id = client_uuid)
    ) INTO result;
    
    RETURN result;
END;
$$;

-- Get recent chat history for client
CREATE FUNCTION get_recent_chat_history(
    client_uuid UUID,
    message_limit INT DEFAULT 50
)
RETURNS TABLE (
    message_id UUID,
    session_id UUID,
    role VARCHAR,
    message TEXT,
    created_at TIMESTAMP WITH TIME ZONE
)
LANGUAGE plpgsql
AS $$
BEGIN
    RETURN QUERY
    SELECT
        cm.id as message_id,
        cm.session_id,
        cm.role,
        cm.message,
        cm.created_at
    FROM chat_messages cm
    WHERE cm.client_id = client_uuid
    ORDER BY cm.created_at DESC
    LIMIT message_limit;
END;
$$;

-- =====================================================
-- STEP 5: CREATE VIEWS
-- =====================================================

-- View: Documents with category information
CREATE OR REPLACE VIEW documents_with_category AS
SELECT 
    d.id,
    d.title,
    d.content,
    d.order_number,
    d.file_name,
    c.id as category_id,
    c.name as category_name,
    d.created_at,
    d.updated_at
FROM documents d
JOIN categories c ON d.category_id = c.id;

-- View: Client progress with details
CREATE OR REPLACE VIEW client_progress_detail AS
SELECT 
    cp.id,
    cp.client_id,
    cl.name as client_name,
    c.id as category_id,
    c.name as category_name,
    d.id as document_id,
    d.title as document_title,
    cp.status,
    cp.notes,
    cp.completed_at,
    cp.created_at,
    cp.updated_at
FROM client_progress cp
JOIN clients cl ON cp.client_id = cl.id
LEFT JOIN categories c ON cp.category_id = c.id
LEFT JOIN documents d ON cp.document_id = d.id;

-- View: Meetings with client details
CREATE OR REPLACE VIEW meetings_with_client AS
SELECT 
    m.id,
    m.client_id,
    cl.name as client_name,
    cl.email as client_email,
    m.meeting_date,
    m.title,
    m.summary,
    m.notes,
    m.action_items,
    m.created_at,
    m.updated_at
FROM meetings m
JOIN clients cl ON m.client_id = cl.id
ORDER BY m.meeting_date DESC;

-- View: Chat sessions with message count
CREATE OR REPLACE VIEW chat_sessions_summary AS
SELECT
    cs.id,
    cs.client_id,
    cl.username as client_username,
    cl.name as client_name,
    cs.session_token,
    cs.started_at,
    cs.ended_at,
    COUNT(cm.id) as message_count,
    MAX(cm.created_at) as last_message_at
FROM chat_sessions cs
LEFT JOIN clients cl ON cs.client_id = cl.id
LEFT JOIN chat_messages cm ON cs.id = cm.session_id
GROUP BY cs.id, cs.client_id, cl.username, cl.name, cs.session_token, cs.started_at, cs.ended_at;

-- =====================================================
-- STEP 6: SEED INITIAL DATA
-- =====================================================

-- Insert categories
INSERT INTO categories (name, description, display_order) VALUES
    ('Black friday', 'Estrategias y campañas para Black Friday', 1),
    ('Bonus extra', 'Contenido adicional y recursos extra', 2),
    ('Campañas flash', 'Guías para campañas flash y promociones rápidas', 3),
    ('Convierte visitas en clientes', 'Optimización de conversión y customer journey', 4),
    ('Email marketing', 'Estrategias de email marketing y Klaviyo', 5),
    ('Entendiendo el juego', 'Fundamentos de ecommerce y métricas', 6),
    ('Google ads', 'Publicidad en Google Ads y Google Merchant Center', 7),
    ('Meta Ads', 'Publicidad en Facebook e Instagram', 8),
    ('Mindset del fundador', 'Mentalidad y psicología del emprendedor', 9),
    ('Shopify basics', 'Fundamentos de Shopify y configuración de tienda', 10)
ON CONFLICT (name) DO NOTHING;

-- =====================================================
-- STEP 7: ADD TABLE COMMENTS
-- =====================================================

COMMENT ON TABLE categories IS 'Stores methodology categories (e.g., Meta Ads, Google Ads, etc.)';
COMMENT ON TABLE documents IS 'Stores individual training documents within each category';
COMMENT ON TABLE document_embeddings IS 'Stores vector embeddings for RAG (Retrieval-Augmented Generation)';
COMMENT ON TABLE clients IS 'Stores client information with authentication for personalized chatbot responses';
COMMENT ON TABLE meetings IS 'Stores meeting records for each client';
COMMENT ON TABLE client_progress IS 'Tracks client progress through the methodology';
COMMENT ON TABLE chat_sessions IS 'Stores chat conversation sessions';
COMMENT ON TABLE chat_messages IS 'Stores individual messages within chat sessions with full logging';

-- =====================================================
-- STEP 8: IMPORT 31 CLIENTS
-- =====================================================
-- Note: This section will be very long as it contains all client data
-- The password_hash values are SHA-256 hashed passwords
-- Demo password format: {companyname}123
-- =====================================================

-- Continue in next section due to character limit...

-- =====================================================
-- SUCCESS MESSAGE
-- =====================================================

DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '✅ ============================================';
  RAISE NOTICE '✅ DATABASE SETUP COMPLETED SUCCESSFULLY!';
  RAISE NOTICE '✅ ============================================';
  RAISE NOTICE '';
  RAISE NOTICE '📊 Tables Created:';
  RAISE NOTICE '   - categories (10 categories seeded)';
  RAISE NOTICE '   - documents';
  RAISE NOTICE '   - document_embeddings';
  RAISE NOTICE '   - clients (ready for 31 client imports)';
  RAISE NOTICE '   - meetings';
  RAISE NOTICE '   - client_progress';
  RAISE NOTICE '   - chat_sessions';
  RAISE NOTICE '   - chat_messages';
  RAISE NOTICE '';
  RAISE NOTICE '🔧 Functions Created:';
  RAISE NOTICE '   - search_documents() - Vector similarity search';
  RAISE NOTICE '   - get_client_stats() - Client statistics';
  RAISE NOTICE '   - get_recent_chat_history() - Chat history retrieval';
  RAISE NOTICE '';
  RAISE NOTICE '👀 Views Created:';
  RAISE NOTICE '   - documents_with_category';
  RAISE NOTICE '   - client_progress_detail';
  RAISE NOTICE '   - meetings_with_client';
  RAISE NOTICE '   - chat_sessions_summary';
  RAISE NOTICE '';
  RAISE NOTICE '🎯 Next Steps:';
  RAISE NOTICE '   1. Run the clients_import_31.sql file to import all 31 clients';
  RAISE NOTICE '   2. Upload and process documents to create embeddings';
  RAISE NOTICE '   3. Configure your backend with Supabase credentials';
  RAISE NOTICE '   4. Test the chatbot functionality';
  RAISE NOTICE '';
END $$;

-- =====================================================
-- RAG Chatbot Database Schema for Supabase
-- =====================================================
-- Instructions for Daniel:
-- 1. Go to your Supabase project
-- 2. Navigate to SQL Editor
-- 3. Copy and paste this entire script
-- 4. Execute it to create all tables
-- =====================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enable pgvector extension for embeddings
CREATE EXTENSION IF NOT EXISTS vector;

-- =====================================================
-- CATEGORIES TABLE
-- Stores the 9 main methodology categories
-- =====================================================
CREATE TABLE categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    display_order INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for faster queries
CREATE INDEX idx_categories_name ON categories(name);

-- =====================================================
-- DOCUMENTS TABLE
-- Stores individual documents from each category
-- =====================================================
CREATE TABLE documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    title VARCHAR(500) NOT NULL,
    content TEXT NOT NULL,
    order_number INTEGER,
    file_name VARCHAR(500),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for faster queries
CREATE INDEX idx_documents_category ON documents(category_id);
CREATE INDEX idx_documents_order ON documents(category_id, order_number);

-- =====================================================
-- DOCUMENT EMBEDDINGS TABLE
-- Stores vector embeddings for RAG retrieval
-- =====================================================
CREATE TABLE document_embeddings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    chunk_text TEXT NOT NULL,
    embedding VECTOR(1536), -- OpenAI ada-002 embeddings are 1536 dimensions
    chunk_index INTEGER NOT NULL,
    metadata JSONB, -- Store additional context like category name, document title, etc.
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for faster vector similarity search
CREATE INDEX idx_embeddings_document ON document_embeddings(document_id);
CREATE INDEX idx_embeddings_vector ON document_embeddings USING ivfflat (embedding vector_cosine_ops);

-- =====================================================
-- CLIENTS TABLE
-- Stores client information for personalization
-- =====================================================
CREATE TABLE clients (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE,
    phone VARCHAR(50),
    client_identifier VARCHAR(255) UNIQUE NOT NULL, -- Used for chat identification
    enrollment_date DATE,
    status VARCHAR(50) DEFAULT 'active', -- active, inactive, paused
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for faster queries
CREATE INDEX idx_clients_identifier ON clients(client_identifier);
CREATE INDEX idx_clients_email ON clients(email);
CREATE INDEX idx_clients_status ON clients(status);

-- =====================================================
-- MEETINGS TABLE
-- Stores client meeting records
-- =====================================================
CREATE TABLE meetings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    meeting_date TIMESTAMP WITH TIME ZONE NOT NULL,
    title VARCHAR(500),
    summary TEXT,
    notes TEXT,
    action_items JSONB, -- Array of action items with status
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for faster queries
CREATE INDEX idx_meetings_client ON meetings(client_id);
CREATE INDEX idx_meetings_date ON meetings(meeting_date DESC);

-- =====================================================
-- CLIENT PROGRESS TABLE
-- Tracks client progress through methodology
-- =====================================================
CREATE TABLE client_progress (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
    document_id UUID REFERENCES documents(id) ON DELETE SET NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'not_started', -- not_started, in_progress, completed
    notes TEXT,
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(client_id, document_id) -- One progress record per client per document
);

-- Indexes for faster queries
CREATE INDEX idx_progress_client ON client_progress(client_id);
CREATE INDEX idx_progress_status ON client_progress(client_id, status);

-- =====================================================
-- CHAT SESSIONS TABLE
-- Stores chat conversation sessions
-- =====================================================
CREATE TABLE chat_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
    session_token VARCHAR(500) UNIQUE NOT NULL,
    started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    ended_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for faster queries
CREATE INDEX idx_sessions_client ON chat_sessions(client_id);
CREATE INDEX idx_sessions_token ON chat_sessions(session_token);
CREATE INDEX idx_sessions_started ON chat_sessions(started_at DESC);

-- =====================================================
-- CHAT MESSAGES TABLE
-- Stores individual chat messages
-- =====================================================
CREATE TABLE chat_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
    client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
    message TEXT NOT NULL, -- User's message
    response TEXT, -- Bot's response
    context_used JSONB, -- Stores which documents/chunks were retrieved
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for faster queries
CREATE INDEX idx_messages_session ON chat_messages(session_id);
CREATE INDEX idx_messages_created ON chat_messages(created_at DESC);

-- =====================================================
-- FUNCTIONS
-- =====================================================

-- Function to update updated_at timestamp automatically
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply update_updated_at trigger to relevant tables
CREATE TRIGGER update_categories_updated_at BEFORE UPDATE ON categories
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_documents_updated_at BEFORE UPDATE ON documents
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_clients_updated_at BEFORE UPDATE ON clients
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_meetings_updated_at BEFORE UPDATE ON meetings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_client_progress_updated_at BEFORE UPDATE ON client_progress
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- FUNCTION FOR VECTOR SIMILARITY SEARCH
-- =====================================================
CREATE OR REPLACE FUNCTION search_documents(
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

-- =====================================================
-- SEED INITIAL CATEGORIES
-- These are the 9 folders from the database directory
-- =====================================================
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
-- ROW LEVEL SECURITY (RLS) POLICIES
-- Optional: Uncomment if you want to enable RLS
-- =====================================================

-- Enable RLS on tables
-- ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE meetings ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE client_progress ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE chat_sessions ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;

-- Example policy: Clients can only see their own data
-- CREATE POLICY "Clients can view own data" ON clients
--     FOR SELECT USING (auth.uid() = id);

-- =====================================================
-- VIEWS FOR EASIER QUERIES
-- =====================================================

-- View to get documents with category information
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

-- View to get client progress with document details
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

-- View to get meeting history with client details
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

-- =====================================================
-- UTILITY FUNCTIONS
-- =====================================================

-- Function to get client statistics
CREATE OR REPLACE FUNCTION get_client_stats(client_uuid UUID)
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
        'chat_sessions', (SELECT COUNT(*) FROM chat_sessions WHERE client_id = client_uuid)
    ) INTO result;
    
    RETURN result;
END;
$$;

-- =====================================================
-- INDEXES FOR PERFORMANCE
-- =====================================================

-- Full text search indexes for documents (optional, for future use)
-- CREATE INDEX idx_documents_content_fts ON documents USING gin(to_tsvector('spanish', content));
-- CREATE INDEX idx_documents_title_fts ON documents USING gin(to_tsvector('spanish', title));

-- =====================================================
-- COMMENTS ON TABLES (Documentation)
-- =====================================================

COMMENT ON TABLE categories IS 'Stores methodology categories (e.g., Meta Ads, Google Ads, etc.)';
COMMENT ON TABLE documents IS 'Stores individual training documents within each category';
COMMENT ON TABLE document_embeddings IS 'Stores vector embeddings for RAG (Retrieval-Augmented Generation)';
COMMENT ON TABLE clients IS 'Stores client information for personalized chatbot responses';
COMMENT ON TABLE meetings IS 'Stores meeting records for each client';
COMMENT ON TABLE client_progress IS 'Tracks client progress through the methodology';
COMMENT ON TABLE chat_sessions IS 'Stores chat conversation sessions';
COMMENT ON TABLE chat_messages IS 'Stores individual messages within chat sessions';

-- =====================================================
-- SETUP COMPLETE
-- =====================================================
-- Next steps:
-- 1. Verify all tables were created successfully
-- 2. Check that pgvector extension is enabled
-- 3. Provide Supabase URL and API keys to the development team
-- =====================================================

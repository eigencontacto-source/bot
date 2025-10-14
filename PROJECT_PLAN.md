# RAG Chatbot Project - Function Specifications

## Project Overview
**Client:** Daniel Moro  
**Platform:** Web-based application  
**Database:** Supabase (PostgreSQL)  
**AI Model:** OpenAI GPT (API provided)  
**Stack:** Node.js, TypeScript, React (frontend), Express (backend)

## Project Requirements
1. Build a RAG (Retrieval-Augmented Generation) chatbot for an e-commerce training community
2. Store methodology documentation (9 categories) in the database
3. Identify individual clients and provide personalized responses
4. Include client-specific data (meetings, history, progress)
5. Combine general methodology with personalized client information
6. Web-based interface accessible to clients

---

## Database Structure

### 1. Categories Table
Stores the main methodology categories (9 folders from database)

```sql
categories (
  id: UUID PRIMARY KEY
  name: VARCHAR (e.g., "Black friday", "Meta Ads", etc.)
  description: TEXT
  created_at: TIMESTAMP
  updated_at: TIMESTAMP
)
```

### 2. Documents Table
Stores individual documents from each category

```sql
documents (
  id: UUID PRIMARY KEY
  category_id: UUID FOREIGN KEY -> categories.id
  title: VARCHAR
  content: TEXT (processed from .doc files)
  order_number: INTEGER (to maintain document order)
  created_at: TIMESTAMP
  updated_at: TIMESTAMP
)
```

### 3. Document Embeddings Table
Stores vector embeddings for RAG retrieval

```sql
document_embeddings (
  id: UUID PRIMARY KEY
  document_id: UUID FOREIGN KEY -> documents.id
  chunk_text: TEXT (chunked document content)
  embedding: VECTOR(1536) (OpenAI ada-002 embeddings)
  chunk_index: INTEGER
  metadata: JSONB (additional context)
  created_at: TIMESTAMP
)
```

### 4. Clients Table
Stores client information for personalization

```sql
clients (
  id: UUID PRIMARY KEY
  name: VARCHAR
  email: VARCHAR UNIQUE
  phone: VARCHAR (optional)
  client_identifier: VARCHAR UNIQUE (for chat identification)
  enrollment_date: DATE
  status: VARCHAR (active, inactive, etc.)
  created_at: TIMESTAMP
  updated_at: TIMESTAMP
)
```

### 5. Meetings Table
Stores client meeting records

```sql
meetings (
  id: UUID PRIMARY KEY
  client_id: UUID FOREIGN KEY -> clients.id
  meeting_date: TIMESTAMP
  title: VARCHAR
  summary: TEXT
  notes: TEXT
  action_items: JSONB
  created_at: TIMESTAMP
  updated_at: TIMESTAMP
)
```

### 6. Client Progress Table
Tracks client progress through methodology

```sql
client_progress (
  id: UUID PRIMARY KEY
  client_id: UUID FOREIGN KEY -> clients.id
  category_id: UUID FOREIGN KEY -> categories.id
  document_id: UUID FOREIGN KEY -> documents.id
  status: VARCHAR (not_started, in_progress, completed)
  notes: TEXT
  completed_at: TIMESTAMP
  created_at: TIMESTAMP
  updated_at: TIMESTAMP
)
```

### 7. Chat Sessions Table
Stores chat conversation sessions

```sql
chat_sessions (
  id: UUID PRIMARY KEY
  client_id: UUID FOREIGN KEY -> clients.id
  started_at: TIMESTAMP
  ended_at: TIMESTAMP
  session_token: VARCHAR
  created_at: TIMESTAMP
)
```

### 8. Chat Messages Table
Stores individual chat messages

```sql
chat_messages (
  id: UUID PRIMARY KEY
  session_id: UUID FOREIGN KEY -> chat_sessions.id
  client_id: UUID FOREIGN KEY -> clients.id
  message: TEXT
  response: TEXT
  context_used: JSONB (stores which documents were retrieved)
  created_at: TIMESTAMP
)
```

---

## Core Functions to Implement

### A. Data Processing Functions

#### 1. Document Parser (`parseDocuments.ts`)
**Purpose:** Extract and parse .doc/.docx files from database folder  
**Input:** File path  
**Output:** Plain text content  
**Dependencies:** `mammoth` or `docx` npm package

```typescript
async function parseDocFile(filePath: string): Promise<string>
async function parseAllDocuments(basePath: string): Promise<DocumentData[]>
```

#### 2. Text Chunker (`textChunker.ts`)
**Purpose:** Split documents into smaller chunks for embedding  
**Strategy:** 
- Chunk size: ~500-800 tokens
- Overlap: 100 tokens
- Maintain semantic boundaries (paragraphs)

```typescript
function chunkText(text: string, maxTokens: number, overlap: number): string[]
```

#### 3. Embedding Generator (`embeddings.ts`)
**Purpose:** Generate OpenAI embeddings for document chunks  
**Model:** text-embedding-ada-002

```typescript
async function generateEmbedding(text: string): Promise<number[]>
async function batchGenerateEmbeddings(texts: string[]): Promise<number[][]>
```

#### 4. Database Seeder (`seedDatabase.ts`)
**Purpose:** Load all documents into Supabase with embeddings

```typescript
async function seedCategories(): Promise<void>
async function seedDocuments(): Promise<void>
async function seedEmbeddings(): Promise<void>
```

---

### B. RAG Retrieval Functions

#### 5. Similarity Search (`vectorSearch.ts`)
**Purpose:** Find relevant document chunks based on user query  
**Method:** Cosine similarity using pgvector

```typescript
async function searchSimilarChunks(
  queryEmbedding: number[], 
  limit: number,
  clientId?: string
): Promise<SearchResult[]>
```

#### 6. Context Builder (`contextBuilder.ts`)
**Purpose:** Build context for LLM from retrieved chunks + client data

```typescript
async function buildContext(
  query: string,
  clientId: string,
  retrievedChunks: SearchResult[]
): Promise<string>
```

---

### C. Client Management Functions

#### 7. Client Authenticator (`clientAuth.ts`)
**Purpose:** Identify and authenticate clients in chat

```typescript
async function identifyClient(identifier: string): Promise<Client | null>
async function createChatSession(clientId: string): Promise<string>
```

#### 8. Client Data Retriever (`clientData.ts`)
**Purpose:** Fetch client-specific information

```typescript
async function getClientMeetings(clientId: string, limit?: number): Promise<Meeting[]>
async function getClientProgress(clientId: string): Promise<Progress[]>
async function getClientHistory(clientId: string): Promise<ClientHistory>
```

---

### D. Chatbot Functions

#### 9. Query Processor (`queryProcessor.ts`)
**Purpose:** Process user query and determine intent

```typescript
async function processQuery(
  query: string,
  clientId: string
): Promise<ProcessedQuery>
```

#### 10. Response Generator (`responseGenerator.ts`)
**Purpose:** Generate chatbot response using OpenAI

```typescript
async function generateResponse(
  query: string,
  context: string,
  clientData: ClientHistory
): Promise<string>
```

#### 11. Chat Handler (`chatHandler.ts`)
**Purpose:** Main orchestrator for chat flow

```typescript
async function handleChatMessage(
  sessionId: string,
  message: string
): Promise<ChatResponse>
```

---

### E. API Endpoints (Backend)

#### Authentication & Session
- `POST /api/auth/identify` - Identify client by name/ID
- `POST /api/chat/session` - Create new chat session
- `GET /api/chat/session/:id` - Get session details

#### Chat
- `POST /api/chat/message` - Send message and get response
- `GET /api/chat/history/:sessionId` - Get chat history

#### Client Data
- `GET /api/client/:id/meetings` - Get client meetings
- `GET /api/client/:id/progress` - Get client progress
- `GET /api/client/:id/profile` - Get client profile

#### Admin (for Daniel to manage data)
- `POST /api/admin/clients` - Add new client
- `PUT /api/admin/clients/:id` - Update client
- `POST /api/admin/meetings` - Add meeting record
- `GET /api/admin/documents` - List all documents

---

### F. Frontend Components

#### 12. Chat Interface (`ChatInterface.tsx`)
**Features:**
- Message input
- Message history display
- Typing indicators
- Client identification flow

#### 13. Client Dashboard (`ClientDashboard.tsx`)
**Features:**
- View meeting history
- Track progress through methodology
- Access to documents

#### 14. Admin Panel (`AdminPanel.tsx`)
**Features:**
- Add/edit clients
- Add meeting notes
- View analytics

---

## Implementation Phases

### Phase 1: Database Setup (Days 1-2)
1. Create Supabase project
2. Define schema and create tables
3. Enable pgvector extension
4. Set up RLS (Row Level Security) policies

### Phase 2: Data Processing (Days 2-3)
1. Implement document parser
2. Build text chunker
3. Generate embeddings for all documents
4. Seed database with methodology data

### Phase 3: Backend API (Days 3-4)
1. Set up Express server with TypeScript
2. Implement authentication
3. Build RAG retrieval logic
4. Create chat handler
5. Implement all API endpoints

### Phase 4: Frontend (Days 4-5)
1. Set up React with TypeScript
2. Build chat interface
3. Implement client identification flow
4. Create dashboard components

### Phase 5: Integration & Testing (Days 5-6)
1. End-to-end testing
2. Performance optimization
3. Error handling
4. Security review

### Phase 6: Deployment & Documentation (Day 7)
1. Deploy to hosting platform
2. Write user guide for Daniel
3. Create admin documentation
4. Final testing

---

## Technology Stack

### Backend
- **Runtime:** Node.js 18+
- **Framework:** Express.js
- **Language:** TypeScript
- **Database:** Supabase (PostgreSQL + pgvector)
- **AI:** OpenAI API (GPT-4/3.5-turbo, text-embedding-ada-002)
- **Document Processing:** mammoth, docx

### Frontend
- **Framework:** React 18
- **Language:** TypeScript
- **UI Library:** TailwindCSS + shadcn/ui
- **State Management:** React Context / Zustand
- **HTTP Client:** Axios

### DevOps
- **Package Manager:** npm/pnpm
- **Bundler:** Vite
- **Environment:** .env files
- **Deployment:** Vercel (frontend), Railway/Render (backend)

---

## Security Considerations

1. **API Key Management:**
   - Store OpenAI API key in environment variables
   - Never expose in client-side code

2. **Client Authentication:**
   - Session tokens for chat sessions
   - Rate limiting on API endpoints

3. **Data Privacy:**
   - RLS policies in Supabase
   - Clients can only access their own data

4. **Input Validation:**
   - Sanitize all user inputs
   - Prevent prompt injection attacks

---

## Success Metrics

1. **Accuracy:** Bot provides relevant responses based on methodology
2. **Personalization:** Bot correctly identifies clients and uses their data
3. **Response Time:** < 3 seconds for query response
4. **User Experience:** Intuitive interface requiring minimal training

---

## Next Steps

1. ✅ Review this plan with client (Daniel)
2. ⬜ Set up Supabase project (Daniel will provide credentials)
3. ⬜ Begin Phase 1: Database setup
4. ⬜ Start document parsing and embedding generation

---

## Notes

- All methodology is in Spanish (documents are in Spanish)
- Bot should respond in Spanish
- Client data will be uploaded by Daniel to the database folder
- Focus on scalability - more clients and documents will be added over time

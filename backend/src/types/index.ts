// =====================================================
// DATABASE TYPES
// =====================================================

export interface Category {
  id: string;
  name: string;
  description: string | null;
  display_order: number | null;
  created_at: string;
  updated_at: string;
}

export interface Document {
  id: string;
  category_id: string;
  title: string;
  content: string;
  order_number: number | null;
  file_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface DocumentEmbedding {
  id: string;
  document_id: string;
  chunk_text: string;
  embedding: number[];
  chunk_index: number;
  metadata: Record<string, any> | null;
  created_at: string;
}

export interface Client {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  client_identifier: string;
  enrollment_date: string | null;
  status: 'active' | 'inactive' | 'paused';
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Meeting {
  id: string;
  client_id: string;
  meeting_date: string;
  title: string | null;
  summary: string | null;
  notes: string | null;
  action_items: ActionItem[] | null;
  created_at: string;
  updated_at: string;
}

export interface ActionItem {
  item: string;
  status: 'pending' | 'in_progress' | 'completed';
  due_date?: string;
}

export interface ClientProgress {
  id: string;
  client_id: string;
  category_id: string | null;
  document_id: string | null;
  status: 'not_started' | 'in_progress' | 'completed';
  notes: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChatSession {
  id: string;
  client_id: string | null;
  session_token: string;
  started_at: string;
  ended_at: string | null;
  created_at: string;
}

export interface ChatMessage {
  id: string;
  session_id: string;
  client_id: string | null;
  message: string;
  response: string | null;
  context_used: Record<string, any> | null;
  created_at: string;
}

// =====================================================
// API REQUEST/RESPONSE TYPES
// =====================================================

export interface IdentifyClientRequest {
  identifier: string;
}

export interface IdentifyClientResponse {
  success: boolean;
  client?: Client;
  session_token?: string;
  message?: string;
}

export interface SendMessageRequest {
  session_token: string;
  message: string;
}

export interface SendMessageResponse {
  success: boolean;
  response?: string;
  context_used?: any[];
  message?: string;
}

export interface ChatHistoryResponse {
  success: boolean;
  messages?: ChatMessage[];
  message?: string;
}

export interface ClientDataResponse {
  success: boolean;
  data?: any;
  message?: string;
}

// =====================================================
// RAG TYPES
// =====================================================

export interface SearchResult {
  id: string;
  document_id: string;
  chunk_text: string;
  similarity: number;
  metadata: {
    category_name?: string;
    document_title?: string;
    [key: string]: any;
  } | null;
}

export interface RAGContext {
  chunks: SearchResult[];
  client_meetings?: Meeting[];
  client_progress?: ClientProgress[];
  client_info?: Client;
}

export interface ChatCompletionContext {
  system_prompt: string;
  user_message: string;
  context_documents: string;
  client_context: string;
}

// =====================================================
// DOCUMENT PROCESSING TYPES
// =====================================================

export interface ParsedDocument {
  category: string;
  title: string;
  content: string;
  file_path: string;
}

export interface DocumentChunk {
  text: string;
  index: number;
  metadata: {
    category: string;
    document_title: string;
    file_name: string;
  };
}

export interface EmbeddingResult {
  chunk: DocumentChunk;
  embedding: number[];
}

// =====================================================
// ERROR TYPES
// =====================================================

export class AppError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public isOperational = true
  ) {
    super(message);
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

export interface ErrorResponse {
  success: false;
  message: string;
  error?: string;
  stack?: string;
}

// =====================================================
// UTILITY TYPES
// =====================================================

export type Status = 'success' | 'error' | 'pending';

export interface APIResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

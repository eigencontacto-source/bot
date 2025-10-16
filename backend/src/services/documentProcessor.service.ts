import mammoth from 'mammoth';
import { supabase } from '../config/database';
import getOpenAI from '../config/openai';
import logger from '../utils/logger';

const CHUNK_SIZE = 800; // tokens
const CHUNK_OVERLAP = 100; // tokens

// Simple token counter (approximate)
function countTokens(text: string): number {
  // Rough approximation: 1 token ≈ 4 characters
  return Math.ceil(text.length / 4);
}

// Split text into chunks
function chunkText(text: string, maxTokens: number, overlap: number): string[] {
  const sentences = text.split(/[.!?]+\s+/).filter(s => s.trim());
  const chunks: string[] = [];
  let currentChunk: string[] = [];
  let currentTokens = 0;

  for (const sentence of sentences) {
    const sentenceTokens = countTokens(sentence);
    
    if (currentTokens + sentenceTokens > maxTokens && currentChunk.length > 0) {
      chunks.push(currentChunk.join('. ') + '.');
      
      // Add overlap
      const overlapSentences = Math.floor(overlap / (currentTokens / currentChunk.length));
      currentChunk = currentChunk.slice(-overlapSentences);
      currentTokens = currentChunk.reduce((sum, s) => sum + countTokens(s), 0);
    }
    
    currentChunk.push(sentence);
    currentTokens += sentenceTokens;
  }

  if (currentChunk.length > 0) {
    chunks.push(currentChunk.join('. ') + '.');
  }

  return chunks;
}

// Parse different file types
export async function parseDocument(buffer: Buffer, fileName: string): Promise<string> {
  const ext = fileName.split('.').pop()?.toLowerCase();

  try {
    switch (ext) {
      case 'doc':
      case 'docx':
        const result = await mammoth.extractRawText({ buffer });
        return result.value.trim();
      
      case 'txt':
        return buffer.toString('utf-8').trim();
      
      case 'pdf':
        // For PDF, you'd need pdf-parse library
        // For now, return error message
        throw new Error('PDF parsing not yet implemented. Please use .doc, .docx, or .txt files.');
      
      default:
        throw new Error(`Unsupported file type: ${ext}`);
    }
  } catch (error) {
    logger.error(`Error parsing document ${fileName}:`, error);
    throw error;
  }
}

// Generate embedding for text
export async function generateEmbedding(text: string): Promise<number[]> {
  try {
    const openai = getOpenAI();
    
    const response = await openai.embeddings.create({
      model: 'text-embedding-ada-002',
      input: text,
    });
    
    return response.data[0].embedding;
  } catch (error) {
    logger.error('Error generating embedding:', error);
    throw error;
  }
}

// Process and store document with embeddings
export async function processDocument(
  fileBuffer: Buffer,
  fileName: string,
  categoryId: string,
  title?: string
): Promise<{ success: boolean; documentId?: string; error?: string }> {
  try {
    logger.info(`Processing document: ${fileName}`);

    // 1. Parse document
    const content = await parseDocument(fileBuffer, fileName);
    
    if (!content || content.length < 50) {
      return {
        success: false,
        error: 'Document content is too short or empty'
      };
    }

    // 2. Create document record
    const { data: document, error: docError } = await supabase
      .from('documents')
      .insert({
        category_id: categoryId,
        title: title || fileName.replace(/\.[^/.]+$/, ''),
        content: content,
        file_name: fileName,
        order_number: 0, // Will be updated by admin if needed
      })
      .select()
      .single();

    if (docError || !document) {
      logger.error('Error creating document:', docError);
      return {
        success: false,
        error: 'Failed to create document record'
      };
    }

    // 3. Chunk the content
    const chunks = chunkText(content, CHUNK_SIZE, CHUNK_OVERLAP);
    logger.info(`Created ${chunks.length} chunks for document ${fileName}`);

    // 4. Generate embeddings and store
    let successCount = 0;
    
    for (let i = 0; i < chunks.length; i++) {
      try {
        const embedding = await generateEmbedding(chunks[i]);
        
        const { error: embError } = await supabase
          .from('document_embeddings')
          .insert({
            document_id: document.id,
            chunk_text: chunks[i],
            embedding: embedding,
            chunk_index: i,
            metadata: {
              file_name: fileName,
              document_title: document.title,
            }
          });

        if (embError) {
          logger.error(`Error storing embedding ${i}:`, embError);
        } else {
          successCount++;
        }

        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (error) {
        logger.error(`Error processing chunk ${i}:`, error);
      }
    }

    logger.info(`Successfully stored ${successCount}/${chunks.length} embeddings`);

    return {
      success: true,
      documentId: document.id
    };
  } catch (error: any) {
    logger.error('Error processing document:', error);
    return {
      success: false,
      error: error.message || 'Unknown error processing document'
    };
  }
}

// Delete document and its embeddings
export async function deleteDocument(documentId: string): Promise<{ success: boolean; error?: string }> {
  try {
    // Delete embeddings first
    const { error: embError } = await supabase
      .from('document_embeddings')
      .delete()
      .eq('document_id', documentId);

    if (embError) {
      logger.error('Error deleting embeddings:', embError);
      return { success: false, error: 'Failed to delete embeddings' };
    }

    // Delete document
    const { error: docError } = await supabase
      .from('documents')
      .delete()
      .eq('id', documentId);

    if (docError) {
      logger.error('Error deleting document:', docError);
      return { success: false, error: 'Failed to delete document' };
    }

    logger.info(`Successfully deleted document ${documentId} and its embeddings`);
    return { success: true };
  } catch (error: any) {
    logger.error('Error in deleteDocument:', error);
    return { success: false, error: error.message };
  }
}

export default {
  parseDocument,
  generateEmbedding,
  processDocument,
  deleteDocument,
  chunkText,
  countTokens
};

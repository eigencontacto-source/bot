import { createClient } from '@supabase/supabase-js'
import OpenAI from 'openai'
import mammoth from 'mammoth'
import * as fs from 'fs'
import * as path from 'path'
import dotenv from 'dotenv'

// Load environment variables from root
dotenv.config({ path: path.join(__dirname, '..', '..', '.env') })

// Configuration
const SUPABASE_URL = process.env.SUPABASE_URL!
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY!
const OPENAI_API_KEY = process.env.OPENAI_API_KEY!
const DATABASE_PATH = path.join(__dirname, '..', '..', 'database')
const CHUNK_SIZE = 800 // tokens
const CHUNK_OVERLAP = 100 // tokens
const BATCH_SIZE = 10

// Initialize clients
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})
const openai = new OpenAI({ apiKey: OPENAI_API_KEY })

// Category mapping (folder names)
const CATEGORIES = [
  'Black friday',
  'Bonus extra',
  'Convierte visitas en clientes',
  'Email marketing',
  'Entendiendo el juego',
  'Google ads',
  'Meta Ads',
  'Mindset del fundador',
  'Shopify basics'
]

interface ParsedDocument {
  category: string
  title: string
  content: string
  filePath: string
  orderNumber: number
}

interface DocumentChunk {
  text: string
  index: number
  metadata: {
    category: string
    documentTitle: string
    fileName: string
  }
}

// Parse .doc/.docx file
async function parseDocFile(filePath: string): Promise<string> {
  try {
    const result = await mammoth.extractRawText({ path: filePath })
    return result.value.trim()
  } catch (error) {
    console.error(`Error parsing ${filePath}:`, error)
    return ''
  }
}

// Get all documents from database folder
async function getAllDocuments(): Promise<ParsedDocument[]> {
  const documents: ParsedDocument[] = []

  for (const category of CATEGORIES) {
    const categoryPath = path.join(DATABASE_PATH, category)
    
    if (!fs.existsSync(categoryPath)) {
      console.warn(`⚠️ Category folder not found: ${category}`)
      continue
    }

    const files = fs.readdirSync(categoryPath)
      .filter(f => f.endsWith('.doc') || f.endsWith('.docx'))
      .sort()

    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      const filePath = path.join(categoryPath, file)
      
      console.log(`📄 Parsing: ${category}/${file}`)
      
      const content = await parseDocFile(filePath)
      
      if (content) {
        documents.push({
          category,
          title: file.replace(/\.docx?$/, ''),
          content,
          filePath,
          orderNumber: i + 1
        })
      }
    }
  }

  return documents
}

// Simple token counter (approximate)
function countTokens(text: string): number {
  // Rough approximation: 1 token ≈ 4 characters
  return Math.ceil(text.length / 4)
}

// Split text into chunks
function chunkText(text: string, maxTokens: number, overlap: number): string[] {
  const sentences = text.split(/[.!?]+\s+/).filter(s => s.trim())
  const chunks: string[] = []
  let currentChunk: string[] = []
  let currentTokens = 0

  for (const sentence of sentences) {
    const sentenceTokens = countTokens(sentence)
    
    if (currentTokens + sentenceTokens > maxTokens && currentChunk.length > 0) {
      chunks.push(currentChunk.join('. ') + '.')
      
      // Add overlap
      const overlapSentences = Math.floor(overlap / (currentTokens / currentChunk.length))
      currentChunk = currentChunk.slice(-overlapSentences)
      currentTokens = currentChunk.reduce((sum, s) => sum + countTokens(s), 0)
    }
    
    currentChunk.push(sentence)
    currentTokens += sentenceTokens
  }

  if (currentChunk.length > 0) {
    chunks.push(currentChunk.join('. ') + '.')
  }

  return chunks
}

// Generate embedding for text
async function generateEmbedding(text: string): Promise<number[]> {
  try {
    const response = await openai.embeddings.create({
      model: 'text-embedding-ada-002',
      input: text,
    })
    return response.data[0].embedding
  } catch (error) {
    console.error('Error generating embedding:', error)
    throw error
  }
}

// Main seeding function
async function seedDatabase() {
  console.log('🚀 Starting database seeding process...\n')

  try {
    // Step 1: Parse all documents
    console.log('📚 Step 1: Parsing documents...')
    const documents = await getAllDocuments()
    console.log(`✅ Parsed ${documents.length} documents\n`)

    if (documents.length === 0) {
      console.error('❌ No documents found!')
      process.exit(1)
    }

    // Step 2: Get or create categories
    console.log('📁 Step 2: Setting up categories...')
    const categoryMap = new Map<string, string>()

    for (const categoryName of CATEGORIES) {
      const { data, error } = await supabase
        .from('categories')
        .select('id')
        .eq('name', categoryName)
        .single()

      if (data) {
        categoryMap.set(categoryName, data.id)
        console.log(`  ✓ Category exists: ${categoryName}`)
      } else {
        console.warn(`  ⚠️ Category not found in DB: ${categoryName}`)
      }
    }
    console.log(`✅ Found ${categoryMap.size} categories\n`)

    // Step 3: Upload documents
    console.log('📤 Step 3: Uploading documents...')
    let uploadedCount = 0

    for (const doc of documents) {
      const categoryId = categoryMap.get(doc.category)
      if (!categoryId) {
        console.warn(`  ⚠️ Skipping ${doc.title} - category not found`)
        continue
      }

      const { data: docData, error: docError } = await supabase
        .from('documents')
        .insert({
          category_id: categoryId,
          title: doc.title,
          content: doc.content,
          order_number: doc.orderNumber,
          file_name: path.basename(doc.filePath)
        })
        .select()
        .single()

      if (docError) {
        console.error(`  ❌ Error uploading ${doc.title}:`, docError.message)
        continue
      }

      uploadedCount++
      console.log(`  ✓ Uploaded: ${doc.category}/${doc.title}`)

      // Step 4: Generate chunks and embeddings
      const chunks = chunkText(doc.content, CHUNK_SIZE, CHUNK_OVERLAP)
      console.log(`    → ${chunks.length} chunks`)

      // Process chunks in batches
      for (let i = 0; i < chunks.length; i += BATCH_SIZE) {
        const batch = chunks.slice(i, i + BATCH_SIZE)
        
        for (let j = 0; j < batch.length; j++) {
          const chunkText = batch[j]
          const chunkIndex = i + j

          try {
            // Generate embedding
            const embedding = await generateEmbedding(chunkText)

            // Upload to database
            const { error: embError } = await supabase
              .from('document_embeddings')
              .insert({
                document_id: docData.id,
                chunk_text: chunkText,
                embedding: embedding,
                chunk_index: chunkIndex,
                metadata: {
                  category: doc.category,
                  document_title: doc.title,
                  file_name: path.basename(doc.filePath)
                }
              })

            if (embError) {
              console.error(`    ❌ Error uploading embedding ${chunkIndex}:`, embError.message)
            }

            // Small delay to avoid rate limiting
            await new Promise(resolve => setTimeout(resolve, 100))
          } catch (error) {
            console.error(`    ❌ Error processing chunk ${chunkIndex}:`, error)
          }
        }
      }
    }

    console.log(`\n✅ Successfully uploaded ${uploadedCount} documents!`)

    // Step 5: Summary
    console.log('\n📊 Summary:')
    const { count: docCount } = await supabase
      .from('documents')
      .select('*', { count: 'exact', head: true })
    
    const { count: embCount } = await supabase
      .from('document_embeddings')
      .select('*', { count: 'exact', head: true })

    console.log(`  📄 Total documents in database: ${docCount}`)
    console.log(`  🔢 Total embeddings generated: ${embCount}`)
    console.log('\n🎉 Database seeding complete!')

  } catch (error) {
    console.error('\n❌ Error during seeding:', error)
    process.exit(1)
  }
}

// Run the seeding
if (require.main === module) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error('Fatal error:', error)
      process.exit(1)
    })
}

export { seedDatabase, getAllDocuments, parseDocFile, chunkText, generateEmbedding }

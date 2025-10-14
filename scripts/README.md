# 📚 Database Seeding Scripts

Scripts to parse .doc/.docx files, generate embeddings, and populate Supabase.

## 🚀 Quick Start

### 1. Install Dependencies

```bash
cd scripts
npm install
```

### 2. Configure Environment

Make sure your root `.env` file has:
```env
SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_KEY=your_supabase_service_key
OPENAI_API_KEY=your_openai_api_key
```

### 3. Run Database Setup (One-Time)

First, execute the database schema in Supabase:
- Go to Supabase SQL Editor
- Run `database_schema.sql` from the root directory
- This creates all tables and seeds categories

### 4. Run the Seeding Script

```bash
npm run seed
```

This will:
1. Parse all 71 .doc/.docx files from `/database` folder
2. Extract text content
3. Split into chunks (~800 tokens each)
4. Generate OpenAI embeddings for each chunk
5. Upload everything to Supabase

## 📋 What Gets Processed

### Documents by Category:
- **Black friday**: 8 documents
- **Bonus extra**: 6 documents  
- **Convierte visitas en clientes**: 6 documents
- **Email marketing**: 8 documents
- **Entendiendo el juego**: 5 documents
- **Google ads**: 8 documents
- **Meta Ads**: 14 documents
- **Mindset del fundador**: 6 documents
- **Shopify basics**: 9 documents

**Total**: ~71 documents → ~200-500 chunks → ~200-500 embeddings

## ⏱️ Estimated Time

- **Parsing documents**: 2-3 minutes
- **Generating embeddings**: 10-20 minutes (depends on OpenAI API)
- **Total**: ~15-25 minutes

## 💰 Cost Estimate

- **OpenAI Embeddings**: ~$0.10 per 1M tokens
- **Estimated cost**: $0.50-$1.00 for all documents

## 📊 What Happens

### Step 1: Parse Documents 📄
```
📄 Parsing: Meta Ads/1 - Qué es un business manager...
✅ Parsed 71 documents
```

### Step 2: Get Categories 📁
```
✓ Category exists: Meta Ads
✓ Category exists: Email marketing
✅ Found 9 categories
```

### Step 3: Upload Documents 📤
```
✓ Uploaded: Meta Ads/1 - Qué es un business manager...
  → 5 chunks
✓ Uploaded: Meta Ads/2 - Vistazo global...
  → 3 chunks
```

### Step 4: Final Summary 📊
```
📄 Total documents in database: 71
🔢 Total embeddings generated: 287
🎉 Database seeding complete!
```

## 🔧 Script Features

- ✅ Automatic .doc/.docx parsing (using Mammoth)
- ✅ Smart text chunking with overlap
- ✅ OpenAI embedding generation
- ✅ Progress logging
- ✅ Error handling
- ✅ Rate limiting protection
- ✅ Batch processing

## 📁 Files Structure

```
scripts/
├── src/
│   └── seedDatabase.ts    # Main seeding script
├── package.json           # Dependencies
├── tsconfig.json          # TypeScript config
└── README.md              # This file
```

## 🐛 Troubleshooting

### "No documents found"
**Solution**: Check that `/database` folder exists with .doc files

### "Category not found in DB"
**Solution**: Run `database_schema.sql` in Supabase first

### "OpenAI API error"
**Solution**: 
- Check API key is correct
- Verify you have API credits
- Check rate limits

### "Supabase connection error"
**Solution**:
- Verify `SUPABASE_URL` and `SUPABASE_SERVICE_KEY`
- Check database schema is created
- Test connection in Supabase dashboard

## ⚙️ Configuration

Edit values in `seedDatabase.ts`:

```typescript
const CHUNK_SIZE = 800      // Token size per chunk
const CHUNK_OVERLAP = 100   // Overlap between chunks
const BATCH_SIZE = 10       // Embeddings per batch
```

## 🔄 Re-running

To re-seed the database:

1. **Clear existing data** (in Supabase SQL Editor):
```sql
TRUNCATE document_embeddings CASCADE;
TRUNCATE documents CASCADE;
```

2. **Run script again**:
```bash
npm run seed
```

## 📝 Notes

- Categories are pre-seeded by `database_schema.sql`
- Script skips files that can't be parsed
- Embeddings are 1536-dimensional vectors (OpenAI ada-002)
- Text is chunked to maintain context while fitting in embedding limits

## ✅ Success Checklist

After running, verify in Supabase:

- [ ] `categories` table has 10 rows
- [ ] `documents` table has ~71 rows
- [ ] `document_embeddings` table has ~200-500 rows
- [ ] Each embedding has a vector of 1536 dimensions

## 📞 Support

- Check console output for detailed logs
- Review error messages for specific issues
- Contact: teodorotjs1905@gmail.com

---

**Ready to seed your database!** 🌱

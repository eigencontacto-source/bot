# 📦 Database Setup - Quick Reference

## 🎯 What You Have

✅ **Complete Supabase Setup SQL** - Ready to paste into Supabase
✅ **31 Client Records** - All imported with session history
✅ **Chat Logging System** - Track all conversations
✅ **Setup Guide** - Step-by-step instructions

---

## 📁 Files You Need

### 1️⃣ **complete_supabase_setup.sql**
- Creates all database tables
- Sets up indexes and functions
- Adds 10 methodology categories
- **RUN THIS FIRST**

### 2️⃣ **clients_import.sql**
- Imports all 31 clients
- Includes session history
- Contains authentication data
- **RUN THIS SECOND**

### 3️⃣ **SUPABASE_SETUP_GUIDE.md**
- Detailed step-by-step guide
- Examples and troubleshooting
- Query references
- **READ THIS FOR DETAILED INSTRUCTIONS**

### 4️⃣ **import_summary.md**
- List of all 31 clients
- Usernames and passwords
- Session counts
- **SEND THIS TO YOUR CLIENT**

---

## ⚡ Quick Start (3 Steps)

### Step 1: Create Supabase Project
Go to [supabase.com](https://supabase.com) → New Project

### Step 2: Run Schema Setup
```sql
-- Paste complete_supabase_setup.sql in SQL Editor
-- Click RUN
```

### Step 3: Import Clients
```sql
-- Paste clients_import.sql in SQL Editor  
-- Click RUN
```

**Done!** ✅ Your database is ready.

---

## 🔑 Client Logins

**Format**: `{username}123`

Examples:
- `almazarareal` / `almazarareal123`
- `arthethm` / `arthethm123`
- `mudrabeyondcrochet` / `mudrabeyondcrochet123`

See `import_summary.md` for all 31 clients.

---

## 📊 Database Tables

| Table | Purpose |
|-------|---------|
| `categories` | 10 methodology categories |
| `documents` | Training documents |
| `document_embeddings` | Vector embeddings for RAG |
| `clients` | 31 client records + auth |
| `meetings` | Client meeting history |
| `client_progress` | Track learning progress |
| `chat_sessions` | Chat conversation sessions |
| `chat_messages` | All chat messages logged |

---

## 💬 Chat Logging

### Automatic Logging
Every chat conversation is logged with:
- Session ID and timestamp
- User messages
- AI responses  
- Context used for response
- Performance metrics

### Retrieve Chat History
```javascript
const { data } = await supabase
  .rpc('get_recent_chat_history', {
    client_uuid: clientId,
    message_limit: 50
  });
```

---

## 🔍 Useful Queries

### Count Clients
```sql
SELECT COUNT(*) FROM clients;
-- Should return: 31
```

### Get Client Stats
```sql
SELECT * FROM get_client_stats('client-uuid');
```

### View Recent Chats
```sql
SELECT * FROM chat_sessions_summary 
ORDER BY last_message_at DESC 
LIMIT 10;
```

---

## 🆘 Troubleshooting

### "Extension vector does not exist"
```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

### Reset Database (⚠️ Deletes all data)
```sql
DROP TABLE IF EXISTS chat_messages CASCADE;
DROP TABLE IF EXISTS chat_sessions CASCADE;
DROP TABLE IF EXISTS client_progress CASCADE;
DROP TABLE IF EXISTS meetings CASCADE;
DROP TABLE IF EXISTS document_embeddings CASCADE;
DROP TABLE IF EXISTS documents CASCADE;
DROP TABLE IF EXISTS clients CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
```

Then re-run both SQL files.

---

## 🎯 Next Steps

1. ✅ Setup Supabase database
2. ✅ Test client authentication
3. ✅ Upload methodology documents
4. ✅ Create embeddings for RAG
5. ✅ Configure backend with Supabase credentials
6. ✅ Test chatbot with real client data

---

## 📖 Documentation

- **Detailed Guide**: See `SUPABASE_SETUP_GUIDE.md`
- **Client List**: See `import_summary.md`
- **Supabase Docs**: https://supabase.com/docs

---

**Questions?** Check `SUPABASE_SETUP_GUIDE.md` for detailed instructions!

# 🚀 Supabase Database Setup Guide
## Complete Setup for AI Role-Based Chatbot

---

## 📋 **Overview**

This guide will help you set up your Supabase database from scratch with:
- ✅ Complete database schema (8 tables)
- ✅ All 31 client records with session data
- ✅ Chat logging system for conversation history
- ✅ Vector embeddings support for RAG
- ✅ Authentication for clients
- ✅ Functions and views for easy querying

---

## 🎯 **What You Need**

1. A Supabase account (free tier works fine)
2. The SQL files from this folder:
   - `complete_supabase_setup.sql` (main schema)
   - `clients_import.sql` (31 client records)

---

## 📝 **Step-by-Step Instructions**

### **STEP 1: Create Supabase Project**

1. Go to [https://supabase.com](https://supabase.com)
2. Click **"Start your project"** or **"New Project"**
3. Fill in:
   - **Project Name**: `ecomsulting-chatbot` (or your choice)
   - **Database Password**: Create a strong password (save it!)
   - **Region**: Choose closest to your users
4. Click **"Create new project"**
5. Wait 1-2 minutes for setup to complete

---

### **STEP 2: Run the Main Setup Script**

1. In your Supabase dashboard, click **"SQL Editor"** in the left sidebar
2. Click **"New query"**
3. Open the file: `complete_supabase_setup.sql`
4. **Copy the entire contents** and paste into the SQL Editor
5. Click **"Run"** (or press Ctrl/Cmd + Enter)
6. Wait for completion (should take ~10 seconds)
7. ✅ You should see success messages in green

**What this creates:**
- 8 tables (categories, documents, clients, etc.)
- 20+ indexes for fast queries
- 3 custom functions
- 4 views for easy data access
- 10 default categories

---

### **STEP 3: Import All 31 Clients**

1. Still in SQL Editor, create another **"New query"**
2. Open the file: `clients_import.sql`
3. **Copy the entire contents** and paste into the SQL Editor
4. Click **"Run"**
5. Wait for completion (may take 30-60 seconds due to large JSON data)
6. ✅ You should see 31 INSERT statements completed

---

### **STEP 4: Verify the Data**

#### Check Tables Created:
```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
ORDER BY table_name;
```

You should see:
- categories
- chat_messages
- chat_sessions
- client_progress
- clients
- document_embeddings
- documents
- meetings

#### Check Categories:
```sql
SELECT name, display_order FROM categories ORDER BY display_order;
```

You should see 10 categories.

#### Check Clients:
```sql
SELECT username, notes->>'businessInfo'->>'companyName' as company 
FROM clients 
ORDER BY username;
```

You should see 31 clients.

---

### **STEP 5: Get Your Supabase Credentials**

1. In Supabase dashboard, go to **Settings** (gear icon) → **API**
2. Copy these values (you'll need them for your app):

```
Project URL: https://xxxxx.supabase.co
anon public key: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
service_role key: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9... (keep secret!)
```

3. **Save these in a `.env` file** in your project root:

```env
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

## 🔐 **Client Authentication**

### **Login Credentials for Testing**

All clients use this password format: `{username}123`

Examples:
- **Username**: `almazarareal` → **Password**: `almazarareal123`
- **Username**: `arthethm` → **Password**: `arthethm123`
- **Username**: `besselfriends` → **Password**: `besselfriends123`

**Full Client List** (see `import_summary.md` for complete list with 31 clients)

---

## 💬 **Chat Logging System**

### **How It Works:**

1. **When a user starts chatting:**
   - A new record is created in `chat_sessions` table
   - Session gets a unique `session_token`

2. **For each message:**
   - User message and AI response are saved in `chat_messages`
   - Includes: role (user/assistant), message text, timestamp
   - Optional: context_used, tokens_used, response_time_ms

3. **The chatbot can retrieve:**
   - Recent chat history for context
   - Full conversation history for the client
   - Statistics about client interactions

### **Example: Logging a Chat Message**

```javascript
// When user sends a message
const { data: session } = await supabase
  .from('chat_sessions')
  .insert({
    client_id: clientId,
    session_token: generateUniqueToken(),
  })
  .select()
  .single();

// Log user message
await supabase.from('chat_messages').insert({
  session_id: session.id,
  client_id: clientId,
  role: 'user',
  message: userMessage,
});

// Log AI response
await supabase.from('chat_messages').insert({
  session_id: session.id,
  client_id: clientId,
  role: 'assistant',
  message: aiResponse,
  context_used: retrievedDocuments,
  tokens_used: completionTokens,
  response_time_ms: responseTime,
});
```

### **Retrieve Chat History**

```javascript
// Get last 50 messages for a client
const { data } = await supabase
  .rpc('get_recent_chat_history', {
    client_uuid: clientId,
    message_limit: 50
  });
```

---

## 📊 **Useful Queries**

### **Get Client Statistics:**
```sql
SELECT * FROM get_client_stats('client-uuid-here');
```

### **View Recent Chat Sessions:**
```sql
SELECT * FROM chat_sessions_summary 
ORDER BY last_message_at DESC 
LIMIT 10;
```

### **Get All Messages for a Session:**
```sql
SELECT role, message, created_at 
FROM chat_messages 
WHERE session_id = 'session-uuid-here'
ORDER BY created_at ASC;
```

### **Find Clients by Company Name:**
```sql
SELECT 
  username,
  notes->>'businessInfo'->>'companyName' as company,
  notes->>'businessInfo'->>'website' as website
FROM clients
WHERE notes->>'businessInfo'->>'companyName' ILIKE '%search term%';
```

---

## 🛠️ **Troubleshooting**

### **Error: "cannot change return type of existing function"**
**Solution**: The setup script now automatically drops existing functions before creating them. If you still see this error, run:
```sql
DROP FUNCTION IF EXISTS search_documents(VECTOR, FLOAT, INT);
DROP FUNCTION IF EXISTS get_client_stats(UUID);
DROP FUNCTION IF EXISTS get_recent_chat_history(UUID, INT);
```
Then re-run the setup script.

### **Error: "extension vector does not exist"**
**Solution**: Run this in SQL Editor:
```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

### **Error: "relation already exists"**
**Solution**: You're re-running the setup. Either:
1. Drop all tables first (see below), OR
2. The script uses `IF NOT EXISTS` so it's safe to run again

### **Complete Database Reset** (⚠️ Deletes Everything)
If you need to start fresh:
```sql
-- Drop all tables
DROP TABLE IF EXISTS chat_messages CASCADE;
DROP TABLE IF EXISTS chat_sessions CASCADE;
DROP TABLE IF EXISTS client_progress CASCADE;
DROP TABLE IF EXISTS meetings CASCADE;
DROP TABLE IF EXISTS document_embeddings CASCADE;
DROP TABLE IF EXISTS documents CASCADE;
DROP TABLE IF EXISTS clients CASCADE;
DROP TABLE IF EXISTS categories CASCADE;

-- Drop all functions
DROP FUNCTION IF EXISTS search_documents(VECTOR, FLOAT, INT);
DROP FUNCTION IF EXISTS get_client_stats(UUID);
DROP FUNCTION IF EXISTS get_recent_chat_history(UUID, INT);
DROP FUNCTION IF EXISTS update_updated_at_column();
```
Then re-run both SQL files.

### **Clients Not Importing**
- Check if `clients_import.sql` file is complete
- Make sure main schema was created first
- Check for JSON syntax errors in the SQL

---

## 📁 **Database Structure**

```
┌─────────────────┐
│   categories    │ (10 methodology categories)
└────────┬────────┘
         │
         ├─────────────────┐
         │                 │
┌────────▼────────┐  ┌────▼────────────────┐
│   documents     │  │  document_embeddings│ (for RAG)
└─────────────────┘  └────────────────────┘

┌─────────────────┐
│     clients     │ (31 clients with auth)
└────────┬────────┘
         │
         ├─────────────────┬──────────────────┬─────────────────┐
         │                 │                  │                 │
┌────────▼────────┐  ┌────▼─────────┐  ┌────▼────────┐  ┌────▼─────────┐
│    meetings     │  │client_progress│  │chat_sessions│  │chat_messages │
└─────────────────┘  └──────────────┘  └─────────────┘  └──────────────┘
```

---

## 🎯 **Next Steps After Setup**

1. ✅ **Test client authentication** in your app
2. ✅ **Upload and process documents** for RAG
3. ✅ **Integrate chat logging** in your chatbot
4. ✅ **Test vector search** functionality
5. ✅ **Configure your backend** with Supabase credentials

---

## 📞 **Need Help?**

- **Supabase Docs**: https://supabase.com/docs
- **SQL Editor**: Test queries directly in Supabase dashboard
- **Table Editor**: View/edit data visually

---

## ✅ **Setup Complete Checklist**

- [ ] Supabase project created
- [ ] Main schema SQL executed successfully
- [ ] 31 clients imported
- [ ] Verified tables and data
- [ ] Copied API credentials to `.env`
- [ ] Tested a sample query
- [ ] Updated backend with Supabase config

---

**🎉 Congratulations!** Your Supabase database is ready for the AI chatbot!

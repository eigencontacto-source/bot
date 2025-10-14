# RAG Chatbot Backend

Express + TypeScript backend API for the RAG Chatbot system.

## 📋 Prerequisites

- Node.js 18+ installed
- npm or pnpm package manager
- Supabase account with database setup
- OpenAI API key

## 🚀 Quick Start

### 1. Install Dependencies

```bash
cd backend
npm install
```

### 2. Configure Environment

Copy the `.env.example` from the root directory to `.env` and fill in your credentials:

```bash
# From the root of the project
cp .env.example .env
```

Then edit `.env` with your actual credentials:
- `SUPABASE_URL`: Your Supabase project URL
- `SUPABASE_ANON_KEY`: Your Supabase anon/public key
- `SUPABASE_SERVICE_KEY`: Your Supabase service role key
- `OPENAI_API_KEY`: Your OpenAI API key
- `JWT_SECRET`: A random 32+ character string

### 3. Run Development Server

```bash
npm run dev
```

The server will start on `http://localhost:3000`

## 📁 Project Structure

```
backend/
├── src/
│   ├── config/           # Configuration files
│   │   ├── env.ts       # Environment variables
│   │   ├── database.ts  # Supabase client
│   │   └── openai.ts    # OpenAI client
│   │
│   ├── types/           # TypeScript type definitions
│   │   └── index.ts     # All type interfaces
│   │
│   ├── utils/           # Utility functions
│   │   └── logger.ts    # Winston logger
│   │
│   ├── services/        # Business logic (to be created)
│   │   ├── rag.ts       # RAG retrieval logic
│   │   ├── chat.ts      # Chat handling
│   │   └── embeddings.ts # Embedding generation
│   │
│   ├── routes/          # API routes (to be created)
│   │   ├── auth.ts      # Authentication routes
│   │   ├── chat.ts      # Chat routes
│   │   ├── client.ts    # Client data routes
│   │   └── admin.ts     # Admin routes
│   │
│   ├── middleware/      # Express middleware (to be created)
│   │   ├── auth.ts      # Authentication middleware
│   │   └── validation.ts # Request validation
│   │
│   ├── app.ts          # Express app configuration
│   └── index.ts        # Server entry point
│
├── package.json        # Dependencies
├── tsconfig.json       # TypeScript configuration
├── nodemon.json        # Nodemon configuration
└── README.md           # This file
```

## 🔧 Available Scripts

```bash
# Development
npm run dev          # Start development server with hot reload

# Building
npm run build        # Compile TypeScript to JavaScript
npm run start        # Run compiled production build

# Type Checking
npm run typecheck    # Check for TypeScript errors

# Linting & Formatting
npm run lint         # Run ESLint
npm run format       # Format code with Prettier

# Database
npm run seed         # Seed database with documents (to be implemented)
```

## 🌐 API Endpoints

### Health Check
- `GET /health` - Server health status
- `GET /` - API information

### Authentication (To be implemented)
- `POST /api/auth/identify` - Identify client by name/ID
- `POST /api/chat/session` - Create new chat session

### Chat (To be implemented)
- `POST /api/chat/message` - Send message and get response
- `GET /api/chat/history/:sessionId` - Get chat history

### Client Data (To be implemented)
- `GET /api/client/:id/meetings` - Get client meetings
- `GET /api/client/:id/progress` - Get client progress
- `GET /api/client/:id/profile` - Get client profile

### Admin (To be implemented)
- `POST /api/admin/clients` - Add new client
- `PUT /api/admin/clients/:id` - Update client
- `POST /api/admin/meetings` - Add meeting record
- `GET /api/admin/documents` - List all documents

## 🔐 Environment Variables

All environment variables are documented in the root `.env.example` file.

### Required Variables:
- `SUPABASE_URL` - Your Supabase project URL
- `SUPABASE_SERVICE_KEY` - Supabase service role key
- `OPENAI_API_KEY` - OpenAI API key
- `JWT_SECRET` - Secret for JWT tokens (32+ chars)

### Optional Variables (have defaults):
- `PORT` - Server port (default: 3000)
- `NODE_ENV` - Environment (default: development)
- `RAG_CONTEXT_LIMIT` - Number of chunks to retrieve (default: 5)
- `RAG_SIMILARITY_THRESHOLD` - Similarity threshold (default: 0.7)
- `CHUNK_SIZE` - Document chunk size (default: 800)

## 🧪 Testing the Server

After starting the server, you can test it:

### Health Check
```bash
curl http://localhost:3000/health
```

Expected response:
```json
{
  "success": true,
  "message": "Server is healthy",
  "timestamp": "2025-10-14T...",
  "environment": "development"
}
```

### Root Endpoint
```bash
curl http://localhost:3000/
```

## 📝 Development Workflow

1. **Start the server**: `npm run dev`
2. **Make changes**: Edit files in `src/`
3. **Auto-reload**: Nodemon will restart the server automatically
4. **Check logs**: See console output for errors and info
5. **Test endpoints**: Use curl, Postman, or your frontend

## 🐛 Troubleshooting

### Server won't start

**Check environment variables:**
```bash
# Make sure .env exists in root directory
ls ../.env

# Verify it has all required variables
cat ../.env
```

**Check port availability:**
```bash
# On Windows
netstat -ano | findstr :3000

# Kill process if port is in use
taskkill /PID <process_id> /F
```

### Database connection fails

1. Verify Supabase credentials in `.env`
2. Check if database schema is created (run `database_schema.sql`)
3. Test connection manually in Supabase dashboard

### OpenAI API errors

1. Verify API key is correct
2. Check API key has sufficient credits
3. Verify model names are correct

## 📊 Logging

Logs are stored in `backend/logs/` directory:
- `error.log` - Error messages only
- `combined.log` - All log messages
- `exceptions.log` - Uncaught exceptions
- `rejections.log` - Unhandled promise rejections

## 🔒 Security Features

- **Helmet**: Security headers
- **CORS**: Cross-origin resource sharing
- **Rate Limiting**: Prevents abuse (60 req/min per IP)
- **Input Validation**: Using Zod for type safety
- **Environment Variables**: Secrets never in code
- **Error Handling**: No stack traces in production

## 🚀 Next Steps

1. ✅ Backend structure created
2. ⬜ Implement RAG services
3. ⬜ Implement API routes
4. ⬜ Create document processing scripts
5. ⬜ Add authentication middleware
6. ⬜ Write tests
7. ⬜ Deploy to production

## 📞 Support

For issues or questions:
- Check logs in `backend/logs/`
- Review environment variables
- Contact: Rinaldo Teodoro - teodorotjs1905@gmail.com

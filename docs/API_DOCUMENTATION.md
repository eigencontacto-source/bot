# RAG Chatbot API Documentation

## Base URL
```
http://localhost:5000/api
```

## Table of Contents
1. [Authentication Routes](#authentication-routes)
2. [Chat Routes](#chat-routes)
3. [Client Management Routes](#client-management-routes)
4. [Admin Routes](#admin-routes)

---

## Authentication Routes

### 1. Identify Client
**POST** `/api/auth/identify`

Identify a client by their unique identifier (email, username, or custom ID).

**Request Body:**
```json
{
  "identifier": "user@example.com"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "clientId": "uuid",
    "name": "John Doe",
    "email": "user@example.com",
    "accessibleCategories": ["Black friday", "Email marketing"]
  }
}
```

**Error Responses:**
- `400` - Identifier is required
- `403` - Client account is not active
- `404` - Client not found

---

### 2. Register Client
**POST** `/api/auth/register`

Register a new client (admin only).

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "user@example.com",
  "username": "johndoe",
  "accessibleCategories": ["Black friday", "Email marketing"]
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "clientId": "uuid",
    "name": "John Doe",
    "email": "user@example.com",
    "accessibleCategories": ["Black friday", "Email marketing"]
  }
}
```

**Error Responses:**
- `400` - Name and email are required
- `409` - Client with this email or username already exists

---

### 3. Validate Client Session
**GET** `/api/auth/validate/:clientId`

Validate a client session.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "clientId": "uuid",
    "name": "John Doe",
    "email": "user@example.com",
    "accessibleCategories": ["Black friday", "Email marketing"]
  }
}
```

**Error Responses:**
- `403` - Client account is not active
- `404` - Client not found

---

## Chat Routes

### 1. Send Message
**POST** `/api/chat/message`

Send a message and get AI response with RAG context.

**Request Body:**
```json
{
  "message": "¿Cómo crear una campaña de Black Friday?",
  "clientId": "uuid",
  "conversationId": "uuid (optional)"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "message": "Para crear una campaña de Black Friday...",
    "conversationId": "uuid",
    "contexts": [
      {
        "documentTitle": "Crear campañas de leads para black friday",
        "category": "Black friday",
        "similarity": 0.87
      }
    ]
  }
}
```

**Error Responses:**
- `400` - Message or Client ID is required
- `500` - Failed to process message

---

### 2. Create Conversation
**POST** `/api/chat/conversation`

Create a new conversation for a client.

**Request Body:**
```json
{
  "clientId": "uuid"
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "conversationId": "uuid"
  }
}
```

---

### 3. Get Client Conversations
**GET** `/api/chat/conversations/:clientId`

Get all conversations for a client.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "conversations": [
      {
        "id": "uuid",
        "created_at": "2025-01-14T00:00:00Z"
      }
    ]
  }
}
```

---

### 4. Get Conversation Messages
**GET** `/api/chat/messages/:conversationId`

Get all messages from a specific conversation.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "messages": [
      {
        "id": "uuid",
        "role": "user",
        "content": "¿Cómo crear una campaña?",
        "created_at": "2025-01-14T00:00:00Z"
      },
      {
        "id": "uuid",
        "role": "assistant",
        "content": "Para crear una campaña...",
        "created_at": "2025-01-14T00:00:01Z"
      }
    ]
  }
}
```

---

## Client Management Routes

### 1. Get Client Information
**GET** `/api/clients/:clientId`

Get detailed information about a client.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "John Doe",
    "email": "user@example.com",
    "username": "johndoe",
    "accessibleCategories": ["Black friday", "Email marketing"],
    "isActive": true,
    "createdAt": "2025-01-01T00:00:00Z",
    "updatedAt": "2025-01-14T00:00:00Z"
  }
}
```

---

### 2. Update Client
**PUT** `/api/clients/:clientId`

Update client information.

**Request Body:**
```json
{
  "name": "John Smith",
  "email": "newmail@example.com",
  "accessibleCategories": ["Black friday", "Meta Ads"],
  "isActive": true
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "name": "John Smith",
    "email": "newmail@example.com",
    "username": "johndoe",
    "accessibleCategories": ["Black friday", "Meta Ads"],
    "isActive": true,
    "updatedAt": "2025-01-14T01:00:00Z"
  }
}
```

---

### 3. Deactivate Client
**DELETE** `/api/clients/:clientId`

Deactivate a client (soft delete).

**Response (200):**
```json
{
  "success": true,
  "message": "Client deactivated successfully"
}
```

---

### 4. Get Client Categories
**GET** `/api/clients/:clientId/categories`

Get accessible categories for a client with details.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "categories": [
      {
        "id": "uuid",
        "name": "Black friday",
        "description": "Black Friday campaign materials"
      },
      {
        "id": "uuid",
        "name": "Email marketing",
        "description": "Email marketing guides"
      }
    ]
  }
}
```

---

## Admin Routes

### 1. Get All Clients
**GET** `/api/admin/clients`

Get all clients in the system.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "clients": [
      {
        "id": "uuid",
        "name": "John Doe",
        "email": "user@example.com",
        "username": "johndoe",
        "accessible_categories": ["Black friday"],
        "is_active": true,
        "created_at": "2025-01-01T00:00:00Z",
        "updated_at": "2025-01-14T00:00:00Z"
      }
    ],
    "total": 1
  }
}
```

---

### 2. Get All Categories
**GET** `/api/admin/categories`

Get all categories with document counts.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "categories": [
      {
        "id": "uuid",
        "name": "Black friday",
        "description": "Black Friday campaigns",
        "created_at": "2025-01-01T00:00:00Z",
        "documentCount": 8
      }
    ],
    "total": 9
  }
}
```

---

### 3. Get All Documents
**GET** `/api/admin/documents?page=1&limit=20`

Get all documents with pagination.

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 20)

**Response (200):**
```json
{
  "success": true,
  "data": {
    "documents": [
      {
        "id": "uuid",
        "title": "Crear campañas de leads para black friday",
        "file_path": "Black friday/1. Crear campañas...",
        "created_at": "2025-01-14T00:00:00Z",
        "categories": {
          "name": "Black friday"
        }
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 70,
      "totalPages": 4
    }
  }
}
```

---

### 4. Get System Statistics
**GET** `/api/admin/stats`

Get system-wide statistics.

**Response (200):**
```json
{
  "success": true,
  "data": {
    "clients": {
      "total": 15,
      "active": 12
    },
    "categories": 9,
    "documents": 70,
    "embeddings": 400,
    "conversations": {
      "total": 150,
      "lastWeek": 25
    },
    "messages": 1200
  }
}
```

---

### 5. Get All Conversations
**GET** `/api/admin/conversations?page=1&limit=20`

Get all conversations with pagination.

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 20)

**Response (200):**
```json
{
  "success": true,
  "data": {
    "conversations": [
      {
        "id": "uuid",
        "created_at": "2025-01-14T00:00:00Z",
        "clients": {
          "name": "John Doe",
          "email": "user@example.com"
        },
        "messageCount": 8
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 150,
      "totalPages": 8
    }
  }
}
```

---

### 6. Delete Conversation
**DELETE** `/api/admin/conversations/:conversationId`

Delete a conversation and all its messages.

**Response (200):**
```json
{
  "success": true,
  "message": "Conversation deleted successfully"
}
```

---

## Error Response Format

All error responses follow this format:

```json
{
  "success": false,
  "error": "Error message description"
}
```

Common HTTP status codes:
- `400` - Bad Request (missing or invalid parameters)
- `403` - Forbidden (access denied)
- `404` - Not Found (resource not found)
- `409` - Conflict (resource already exists)
- `500` - Internal Server Error

---

## Notes

1. **Rate Limiting**: All API endpoints are rate-limited (100 requests per 15 minutes by default)
2. **CORS**: Configured to allow requests from the frontend URL
3. **Authentication**: Currently uses client identification. Can be extended with JWT tokens
4. **Pagination**: Admin routes support pagination with `page` and `limit` query parameters

---

## Testing the API

You can test the API using tools like:
- **Postman**: Import the endpoints and test interactively
- **cURL**: Command-line testing
- **Thunder Client** (VS Code extension): In-editor API testing

Example cURL request:
```bash
curl -X POST http://localhost:5000/api/auth/identify \
  -H "Content-Type: application/json" \
  -d '{"identifier": "user@example.com"}'
```

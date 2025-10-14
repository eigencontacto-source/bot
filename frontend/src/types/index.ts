// =====================================================
// Core Data Types
// =====================================================

export interface BusinessData {
  businessName: string
  businessType: string
  monthlyRevenue: string
  mainChallenges: string[]
  experienceLevel: string
  preferredCategories: string[]
  registrationDate: string
}

export interface Client {
  id: string
  name: string
  email: string
  businessData?: BusinessData
}

export interface ChatMessage {
  id: string
  message: string
  response: string | null
  created_at: string
  isUser: boolean
}

export interface ChatSession {
  id: string
  session_token: string
  started_at: string
}

export interface APIResponse<T = any> {
  success: boolean
  data?: T
  message?: string
  error?: string
}

export interface IdentifyResponse {
  success: boolean
  data: {
    clientId: string
    name: string
    email: string
    accessibleCategories: string[]
  }
  error?: string
}

export interface SendMessageResponse {
  success: boolean
  data: {
    message: string
    conversationId: string
    contexts: Array<{
      documentTitle: string
      category: string
      similarity: number
    }>
  }
  error?: string
}

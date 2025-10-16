// =====================================================
// Core Data Types
// =====================================================

export interface ClientSession {
  date: string
  notes: string | string[] // Support both formats
  topics?: string[]
  commitments?: string[]
  advisor?: string
}

export interface BusinessData {
  businessName: string
  businessType: string
  monthlyRevenue: string
  mainChallenges: string[]
  experienceLevel: string
  preferredCategories: string[]
  registrationDate: string
  // Enhanced fields for detailed client data
  businessInfo?: {
    startDate?: string
    businessName?: string
    legalName?: string
    address?: string
    website?: string
    instagram?: string
  }
  sessions?: ClientSession[]
  challenges?: string[]
  tools?: {
    shopify?: boolean
    klaviyo?: boolean
    metaAds?: boolean
    googleAds?: boolean
    hotjar?: boolean
    pixelInstalled?: boolean
  }
}

export interface Client {
  id: string
  name: string
  email: string
  username?: string
  businessData?: BusinessData
}

export interface ChatMessage {
  id: string
  message: string
  response: string | null
  created_at: string
  isUser: boolean
}

export interface ChatSessionData {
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
    token?: string
    user: {
      id: string
      name: string
      email: string
      username?: string
      role: string
    }
    client?: {
      id: string
      name: string
      email: string
      username?: string
    }
    accessibleCategories?: string[]
    // Legacy fields for backward compatibility
    clientId?: string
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

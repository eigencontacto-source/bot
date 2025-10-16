import axios from 'axios'
import type { IdentifyResponse, SendMessageResponse } from '../types/index.js'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Add JWT token to all requests if available
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Handle 401 errors by clearing token and redirecting to login
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('authToken')
      // Optionally redirect to login or clear app state
    }
    return Promise.reject(error)
  }
)

export const identifyClient = async (identifier: string): Promise<IdentifyResponse> => {
  const response = await api.post<IdentifyResponse>('/auth/identify', { identifier })
  return response.data
}

export const registerClient = async (data: {
  name: string
  email: string
  username: string
  password: string
  notes?: string
}): Promise<IdentifyResponse> => {
  const response = await api.post<IdentifyResponse>('/auth/register', data)
  return response.data
}

export const sendMessage = async (
  clientId: string,
  message: string,
  conversationId?: string
): Promise<SendMessageResponse> => {
  const response = await api.post<SendMessageResponse>('/chat/message', {
    clientId,
    message,
    conversationId,
  })
  return response.data
}

export const createConversation = async (clientId: string) => {
  const response = await api.post('/chat/conversation', { clientId })
  return response.data
}

export const getChatHistory = async (sessionId: string) => {
  const response = await api.get(`/chat/history/${sessionId}`)
  return response.data
}

export const getConversations = async (clientId: string) => {
  const response = await api.get(`/chat/conversations/${clientId}`)
  return response.data
}

export const getConversationMessages = async (conversationId: string) => {
  const response = await api.get(`/chat/messages/${conversationId}`)
  return response.data
}

export default api

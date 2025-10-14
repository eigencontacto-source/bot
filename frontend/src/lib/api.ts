import axios from 'axios'
import type { IdentifyResponse, SendMessageResponse } from '../types/index.js'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

export const identifyClient = async (identifier: string): Promise<IdentifyResponse> => {
  const response = await api.post<IdentifyResponse>('/auth/identify', { identifier })
  return response.data
}

export const registerClient = async (data: {
  name: string
  email: string
  phone?: string
  clientIdentifier: string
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

export default api

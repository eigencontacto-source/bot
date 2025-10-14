import { create } from 'zustand'
import type { Client, ChatMessage } from '../types/index.js'

interface ChatStore {
  client: Client | null
  conversationId: string | null
  messages: ChatMessage[]
  isLoading: boolean
  error: string | null
  
  setClient: (client: Client | null) => void
  setConversationId: (id: string | null) => void
  addMessage: (message: ChatMessage) => void
  setMessages: (messages: ChatMessage[]) => void
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
  clearChat: () => void
}

export const useChatStore = create<ChatStore>((set) => ({
  client: null,
  conversationId: null,
  messages: [],
  isLoading: false,
  error: null,
  
  setClient: (client) => set({ client }),
  setConversationId: (conversationId) => set({ conversationId }),
  addMessage: (message) => set((state) => ({ 
    messages: [...state.messages, message] 
  })),
  setMessages: (messages) => set({ messages }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  clearChat: () => set({ 
    client: null, 
    conversationId: null, 
    messages: [], 
    error: null 
  }),
}))

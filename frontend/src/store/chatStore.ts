import { create } from 'zustand'
import type { Client, ChatMessage } from '../types/index.js'

interface ChatStore {
  client: Client | null
  conversationId: string | null
  messages: ChatMessage[]
  isLoading: boolean
  error: string | null
  isLoadingHistory: boolean
  
  setClient: (client: Client | null) => void
  setConversationId: (id: string | null) => void
  addMessage: (message: ChatMessage) => void
  setMessages: (messages: ChatMessage[]) => void
  setLoading: (loading: boolean) => void
  setLoadingHistory: (loading: boolean) => void
  setError: (error: string | null) => void
  clearChat: () => void
  loadChatHistory: (clientId: string) => Promise<void>
}

export const useChatStore = create<ChatStore>((set) => ({
  client: null,
  conversationId: null,
  messages: [],
  isLoading: false,
  isLoadingHistory: false,
  error: null,
  
  setClient: (client) => set({ client }),
  setConversationId: (conversationId) => set({ conversationId }),
  addMessage: (message) => set((state) => ({ 
    messages: [...state.messages, message] 
  })),
  setMessages: (messages) => set({ messages }),
  setLoading: (isLoading) => set({ isLoading }),
  setLoadingHistory: (isLoadingHistory) => set({ isLoadingHistory }),
  setError: (error) => set({ error }),
  clearChat: () => set({ 
    client: null, 
    conversationId: null, 
    messages: [], 
    error: null 
  }),
  loadChatHistory: async (clientId: string) => {
    try {
      set({ isLoadingHistory: true, error: null })
      
      // Import API functions dynamically to avoid circular dependency
      const { getConversations, getConversationMessages } = await import('../lib/api')
      
      // Get all conversations for the client
      const conversationsResponse = await getConversations(clientId)
      
      if (conversationsResponse.success && conversationsResponse.data?.conversations?.length > 0) {
        // Get the most recent conversation
        const mostRecentConversation = conversationsResponse.data.conversations[0]
        
        // Set the conversation ID
        set({ conversationId: mostRecentConversation.id })
        
        // Get messages for this conversation
        const messagesResponse = await getConversationMessages(mostRecentConversation.id)
        
        if (messagesResponse.success && messagesResponse.data?.messages) {
          // Transform messages to match the expected format
          const formattedMessages = messagesResponse.data.messages.map((msg: any) => ({
            id: msg.id,
            message: msg.role === 'user' ? msg.message : '', // User message
            response: msg.role === 'assistant' ? msg.message : null, // Bot response
            created_at: msg.created_at,
            isUser: msg.role === 'user'
          }))
          
          set({ messages: formattedMessages })
        }
      }
    } catch (error) {
      console.error('Error loading chat history:', error)
      set({ error: 'Error al cargar el historial de chat' })
    } finally {
      set({ isLoadingHistory: false })
    }
  },
}))

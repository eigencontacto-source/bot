import { useState, useRef, useEffect } from 'react'
import { Send, Loader2, Bot, User, Sparkles } from 'lucide-react'
import { useChatStore } from '../store/chatStore'
import { sendMessage, createConversation } from '../lib/api'
import { formatTime } from '../lib/utils'
import Button from './Button'
import Input from './Input'
import { ScrollArea } from './ui/scroll-area'
import { Avatar, AvatarFallback } from './ui/avatar'
import ReactMarkdown from 'react-markdown'

export default function ChatInterface() {
  const [input, setInput] = useState('')
  const { 
    client, 
    conversationId, 
    messages, 
    isLoading, 
    isLoadingHistory,
    setLoading, 
    addMessage, 
    setError, 
    setConversationId,
    loadChatHistory
  } = useChatStore()
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  // Load chat history when component mounts and client is available
  useEffect(() => {
    if (client?.id && messages.length === 0 && !isLoadingHistory) {
      loadChatHistory(client.id)
    }
  }, [client?.id, messages.length, isLoadingHistory, loadChatHistory])

  const handleSend = async () => {
    if (!input.trim() || !client || isLoading) return

    const userMessage = input.trim()
    setInput('')
    setLoading(true)
    setError(null)

    // Add user message
    addMessage({
      id: Date.now().toString(),
      message: userMessage,
      response: null,
      created_at: new Date().toISOString(),
      isUser: true,
    })

    try {
      // Create conversation if none exists
      let currentConversationId = conversationId
      if (!currentConversationId) {
        const convResponse = await createConversation(client.id)
        if (convResponse.success) {
          currentConversationId = convResponse.data.conversationId
          setConversationId(currentConversationId)
        }
      }
      
      const response = await sendMessage(client.id, userMessage, currentConversationId || undefined)
      
      if (response.success && response.data) {
        // Update conversation ID if returned
        if (response.data.conversationId && response.data.conversationId !== conversationId) {
          setConversationId(response.data.conversationId)
        }
        
        // Add bot response
        addMessage({
          id: (Date.now() + 1).toString(),
          message: userMessage,
          response: response.data.message,
          created_at: new Date().toISOString(),
          isUser: false,
        })
      } else {
        setError(response.error || 'Error al enviar el mensaje')
      }
    } catch (error: any) {
      setError(error.response?.data?.error || 'Error de conexión')
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Chat Header */}
      <div className="flex items-center gap-3 px-6 py-4 border-b border-border bg-card/50 backdrop-blur-sm">
        <Avatar className="w-11 h-11 border-2 border-primary/20">
          <AvatarFallback className="bg-gradient-to-br from-primary to-primary/80 text-primary-foreground">
            <Bot className="w-6 h-6" />
          </AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            Asistente de E-commerce
            <Sparkles className="w-4 h-4 text-primary animate-pulse" />
          </h2>
          <p className="text-sm text-muted-foreground">
            Conversando con {client?.name || 'Cliente'}
          </p>
        </div>
      </div>

      {/* Messages Container */}
      <ScrollArea className="flex-1 px-4 py-6">
        <div className="space-y-4">
        {isLoadingHistory && (
          <div className="flex flex-col items-center justify-center h-full text-center animate-fade-in px-4">
            <div className="loading-dots flex gap-1 mb-4">
              <span className="w-2 h-2 bg-primary/60 rounded-full animate-pulse"></span>
              <span className="w-2 h-2 bg-primary/60 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></span>
              <span className="w-2 h-2 bg-primary/60 rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></span>
            </div>
            <p className="text-sm text-muted-foreground">Cargando historial de chat...</p>
          </div>
        )}
        
        {!isLoadingHistory && messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center animate-fade-in px-4">
            <Avatar className="w-20 h-20 mb-6 border-2 border-primary/20 shadow-lg">
              <AvatarFallback className="bg-gradient-to-br from-primary to-primary/80 text-primary-foreground">
                <Bot className="w-10 h-10" />
              </AvatarFallback>
            </Avatar>
            <h3 className="text-2xl font-bold mb-2 flex items-center gap-2">
              ¡Bienvenido!
              <Sparkles className="w-6 h-6 text-primary" />
            </h3>
            <p className="text-muted-foreground max-w-md text-lg mb-6">
              Soy tu asistente personalizado de e-commerce. Puedo ayudarte con información sobre 
              metodología, campañas, herramientas y mucho más.
            </p>
            {/* Show client's preferred categories if available */}
            {client?.businessData?.preferredCategories && client.businessData.preferredCategories.length > 0 ? (
              <div className="w-full max-w-2xl">
                <p className="text-sm text-muted-foreground mb-3">Tus categorías de interés:</p>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {client.businessData.preferredCategories.slice(0, 6).map((category) => (
                    <div key={category} className="p-4 rounded-lg bg-card border border-border text-left hover:border-primary/50 transition-colors">
                      <p className="text-sm font-medium">📚 {category}</p>
                      <p className="text-xs text-muted-foreground mt-1">Pregúntame sobre esto</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-w-2xl">
                <div className="p-4 rounded-lg bg-card border border-border text-left">
                  <p className="text-sm text-muted-foreground">Pregunta sobre:</p>
                  <p className="text-sm font-medium mt-1">"Estrategias de Black Friday"</p>
                </div>
                <div className="p-4 rounded-lg bg-card border border-border text-left">
                  <p className="text-sm text-muted-foreground">O consulta sobre:</p>
                  <p className="text-sm font-medium mt-1">"Optimización de Google Ads"</p>
                </div>
              </div>
            )}
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-3 animate-slide-in ${msg.isUser ? 'justify-end' : 'justify-start'}`}
          >
            {!msg.isUser && (
              <Avatar className="w-9 h-9 flex-shrink-0 mt-1 border border-primary/20">
                <AvatarFallback className="bg-gradient-to-br from-primary/10 to-primary/5">
                  <Bot className="w-5 h-5 text-primary" />
                </AvatarFallback>
              </Avatar>
            )}

            <div className={`flex flex-col max-w-[70%] ${msg.isUser ? 'items-end' : 'items-start'}`}>
              <div
                className={`rounded-2xl px-4 py-3 shadow-sm ${
                  msg.isUser
                    ? 'bg-gradient-to-br from-primary to-primary/90 text-primary-foreground'
                    : 'bg-card border border-border text-foreground'
                }`}
              >
                {msg.isUser ? (
                  <p className="text-sm leading-relaxed">{msg.message}</p>
                ) : (
                  <div className="prose prose-sm">
                    <ReactMarkdown>{msg.response || ''}</ReactMarkdown>
                  </div>
                )}
              </div>
              <span className="text-xs text-muted-foreground mt-1 px-2">
                {formatTime(msg.created_at)}
              </span>
            </div>

            {msg.isUser && (
              <Avatar className="w-9 h-9 flex-shrink-0 mt-1 border border-border">
                <AvatarFallback className="bg-gradient-to-br from-secondary to-secondary/80">
                  <User className="w-5 h-5 text-secondary-foreground" />
                </AvatarFallback>
              </Avatar>
            )}
          </div>
        ))}

        {isLoading && (
          <div className="flex gap-3 animate-slide-in">
            <Avatar className="w-9 h-9 flex-shrink-0 border border-primary/20">
              <AvatarFallback className="bg-gradient-to-br from-primary/10 to-primary/5">
                <Bot className="w-5 h-5 text-primary animate-pulse" />
              </AvatarFallback>
            </Avatar>
            <div className="flex items-center gap-2 bg-card border border-border shadow-sm rounded-2xl px-4 py-3">
              <div className="loading-dots flex gap-1">
                <span className="w-2 h-2 bg-primary/60 rounded-full"></span>
                <span className="w-2 h-2 bg-primary/60 rounded-full"></span>
                <span className="w-2 h-2 bg-primary/60 rounded-full"></span>
              </div>
              <span className="text-sm text-muted-foreground">Pensando...</span>
            </div>
          </div>
        )}

          <div ref={messagesEndRef} />
        </div>
      </ScrollArea>

      {/* Input Area */}
      <div className="px-6 py-4 border-t border-border bg-card">
        <div className="flex gap-2">
          <Input
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Escribe tu pregunta aquí..."
            disabled={isLoading}
            className="flex-1"
          />
          <Button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            size="md"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground mt-2 text-center">
          El asistente puede cometer errores. Verifica la información importante.
        </p>
      </div>
    </div>
  )
}

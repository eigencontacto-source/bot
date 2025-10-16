import { useState } from 'react'
import { LogIn, Bot, Sparkles, UserPlus } from 'lucide-react'
import { useChatStore } from '../store/chatStore'
import Button from './Button'
import Input from './Input'
import ClientRegistration from './ClientRegistration'
import axios from 'axios'

const API_URL = 'http://localhost:3000/api'

export default function LoginScreen() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showRegistration, setShowRegistration] = useState(false)
  const { setClient, setConversationId, loadChatHistory } = useChatStore()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!username.trim()) {
      setError('Por favor ingresa tu usuario')
      return
    }

    if (!password) {
      setError('Por favor ingresa tu contraseña')
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const response = await axios.post(`${API_URL}/auth/login`, {
        username: username.trim(),
        password,
      })
      
      if (response.data.success) {
        // Handle both new and legacy response formats
        const token = response.data.data?.token || response.data.token
        const user = response.data.data?.user || response.data.data?.client || response.data.client
        
        if (!token || !user) {
          setError('Error: Respuesta inválida del servidor')
          return
        }
        
        // Save token to localStorage
        localStorage.setItem('authToken', token)
        localStorage.setItem('client', JSON.stringify(user))

        // Fetch full client data including notes (business data)
        try {
          const clientResponse = await axios.get(`${API_URL}/clients/${user.id}`, {
            headers: { Authorization: `Bearer ${token}` }
          })
          
          let businessData = undefined
          if (clientResponse.data.success && clientResponse.data.data?.notes) {
            try {
              businessData = JSON.parse(clientResponse.data.data.notes)
            } catch (e) {
              console.warn('Could not parse business data:', e)
            }
          }
          
          // Update store with business data
          setClient({
            id: user.id,
            name: user.name,
            email: user.email,
            username: user.username,
            businessData,
          })
        } catch (fetchError) {
          console.warn('Could not fetch full client data:', fetchError)
          // Still set basic client info
          setClient({
            id: user.id,
            name: user.name,
            email: user.email,
            username: user.username,
          })
        }
        
        setConversationId(null) // Will be created on first message
        
        // Load chat history after successful login
        try {
          await loadChatHistory(user.id)
        } catch (historyError) {
          console.warn('Could not load chat history:', historyError)
          // Continue anyway - chat history loading is not critical
        }
      } else {
        setError(response.data.message || 'Error al iniciar sesión')
      }
    } catch (error: any) {
      console.error('Login error:', error)
      if (error.response?.data?.message) {
        setError(error.response.data.message)
      } else {
        setError('Error de conexión. Por favor intenta de nuevo.')
      }
    } finally {
      setIsLoading(false)
    }
  }

  if (showRegistration) {
    return <ClientRegistration onBack={() => setShowRegistration(false)} />
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/5 p-4">
      <div className="w-full max-w-md">
        {/* Logo/Header Section */}
        <div className="text-center mb-8 animate-fade-in">
          <div className="flex items-center justify-center w-20 h-20 mx-auto mb-4 rounded-2xl bg-primary text-primary-foreground shadow-lg">
            <Bot className="w-10 h-10" />
          </div>
          <h1 className="text-3xl font-bold mb-2 bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
            Asistente de E-commerce
          </h1>
          <p className="text-muted-foreground flex items-center justify-center gap-1">
            <Sparkles className="w-4 h-4" />
            Tu ayudante personalizado de negocios online
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-card border border-border rounded-2xl shadow-xl p-8 animate-slide-in">
          <div className="mb-6">
            <h2 className="text-2xl font-semibold mb-2">¡Bienvenido!</h2>
            <p className="text-sm text-muted-foreground">
              Ingresa tu identificador para comenzar a chatear
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="username" className="block text-sm font-medium mb-2">
                Usuario
              </label>
              <Input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Tu nombre de usuario"
                disabled={isLoading}
                className="w-full"
                autoFocus
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium mb-2">
                Contraseña
              </label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Tu contraseña"
                disabled={isLoading}
                className="w-full"
              />
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 animate-slide-in">
                <p className="text-sm text-destructive">{error}</p>
              </div>
            )}

            <div className="space-y-3">
              <Button
                type="submit"
                isLoading={isLoading}
                disabled={isLoading || !username.trim() || !password}
                className="w-full"
                size="lg"
              >
                <LogIn className="w-4 h-4 mr-2" />
                Iniciar Conversación
              </Button>
              
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowRegistration(true)}
                className="w-full"
                size="lg"
              >
                <UserPlus className="w-4 h-4 mr-2" />
                Registrarse como Nuevo Cliente
              </Button>
            </div>
          </form>

          {/* Info Section */}
          <div className="mt-6 pt-6 border-t border-border">
            <p className="text-xs text-muted-foreground text-center">
              Al continuar, aceptas nuestros términos de servicio y política de privacidad
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-6 text-sm text-muted-foreground animate-fade-in">
          <p>¿No tienes una cuenta?</p>
          <p className="mt-1">Contacta con tu administrador para obtener acceso</p>
        </div>
      </div>
    </div>
  )
}

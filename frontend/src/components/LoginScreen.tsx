import { useState } from 'react'
import { LogIn, Bot, Sparkles, UserPlus } from 'lucide-react'
import { useChatStore } from '../store/chatStore'
import { identifyClient } from '../lib/api'
import Button from './Button'
import Input from './Input'
import ClientRegistration from './ClientRegistration'

export default function LoginScreen() {
  const [identifier, setIdentifier] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showRegistration, setShowRegistration] = useState(false)
  const { setClient, setConversationId } = useChatStore()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!identifier.trim()) {
      setError('Por favor ingresa tu identificador')
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const response = await identifyClient(identifier.trim())
      
      if (response.success && response.data) {
        setClient({
          id: response.data.clientId,
          name: response.data.name,
          email: response.data.email
        })
        setConversationId(null) // Will be created on first message
      } else {
        setError(response.error || 'No se pudo identificar el cliente')
      }
    } catch (error: any) {
      setError(error.response?.data?.error || 'Error de conexión. Por favor intenta de nuevo.')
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
              <label htmlFor="identifier" className="block text-sm font-medium mb-2">
                Identificador de Cliente
              </label>
              <Input
                id="identifier"
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="ej: juan_perez"
                disabled={isLoading}
                className="w-full"
                autoFocus
              />
              <p className="text-xs text-muted-foreground mt-1">
                Usa el identificador que te proporcionó tu asesor
              </p>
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
                disabled={isLoading || !identifier.trim()}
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
          <p>¿No tienes un identificador?</p>
          <p className="mt-1">Contacta a tu asesor para obtener acceso</p>
        </div>
      </div>
    </div>
  )
}

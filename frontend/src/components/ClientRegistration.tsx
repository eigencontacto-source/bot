import { useState } from 'react'
import Button from './Button'
import Input from './Input'
import { useChatStore } from '../store/chatStore'
import { registerClient } from '../lib/api'
import { ArrowLeft, UserPlus } from 'lucide-react'

interface ClientData {
  name: string
  email: string
  username: string
  password: string
  confirmPassword: string
  businessName: string
  businessType: string
  monthlyRevenue: string
  mainChallenges: string[]
  experienceLevel: string
  preferredCategories: string[]
}

const BUSINESS_TYPES = [
  'E-commerce / Tienda Online',
  'Dropshipping',
  'Amazon FBA',
  'Shopify Store',
  'Marketplace (eBay, Mercado Libre)',
  'Productos Físicos',
  'Productos Digitales',
  'Servicios',
  'Otro'
]

const REVENUE_RANGES = [
  'Menos de $1,000/mes',
  '$1,000 - $5,000/mes',
  '$5,000 - $10,000/mes',
  '$10,000 - $25,000/mes',
  '$25,000 - $50,000/mes',
  'Más de $50,000/mes'
]

const EXPERIENCE_LEVELS = [
  'Principiante (0-6 meses)',
  'Intermedio (6 meses - 2 años)',
  'Avanzado (2+ años)',
  'Experto (5+ años)'
]

const CATEGORIES = [
  'Black Friday',
  'Email Marketing',
  'Meta Ads',
  'Google Ads',
  'Shopify Basics',
  'Conversión de Visitas',
  'Mindset del Fundador',
  'Campañas Flash',
  'Bonus Extra'
]

const MAIN_CHALLENGES = [
  'Generar más tráfico',
  'Aumentar conversiones',
  'Mejorar ROAS',
  'Email marketing efectivo',
  'Optimizar anuncios',
  'Aumentar AOV (valor promedio de orden)',
  'Retener clientes',
  'Escalar el negocio',
  'Automatizar procesos',
  'Reducir costos de adquisición'
]

export default function ClientRegistration({ onBack }: { onBack: () => void }) {
  const [formData, setFormData] = useState<ClientData>({
    name: '',
    email: '',
    username: '',
    password: '',
    confirmPassword: '',
    businessName: '',
    businessType: '',
    monthlyRevenue: '',
    mainChallenges: [],
    experienceLevel: '',
    preferredCategories: []
  })
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { setClient, setError: setChatError } = useChatStore()

  const handleInputChange = (field: keyof ClientData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const handleArrayChange = (field: 'mainChallenges' | 'preferredCategories', value: string, checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      [field]: checked
        ? [...prev[field], value]
        : prev[field].filter(item => item !== value)
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    try {
      // Validate required fields
      if (!formData.name || !formData.email || !formData.username || !formData.password || !formData.businessName) {
        throw new Error('Por favor completa los campos requeridos')
      }

      // Validate password match
      if (formData.password !== formData.confirmPassword) {
        throw new Error('Las contraseñas no coinciden')
      }

      // Validate password length
      if (formData.password.length < 6) {
        throw new Error('La contraseña debe tener al menos 6 caracteres')
      }

      // Build notes with business data
      const notes = JSON.stringify({
        businessName: formData.businessName,
        businessType: formData.businessType,
        monthlyRevenue: formData.monthlyRevenue,
        mainChallenges: formData.mainChallenges,
        experienceLevel: formData.experienceLevel,
        preferredCategories: formData.preferredCategories,
        registrationDate: new Date().toISOString()
      })

      // Register the client with the new auth endpoint
      const response = await registerClient({
        name: formData.name,
        email: formData.email,
        username: formData.username,
        password: formData.password,
        notes: notes
      })
      
      if (response.success && response.data) {
        // Store the JWT token
        if (response.data.token) {
          localStorage.setItem('authToken', response.data.token)
        }

        // Parse business data from notes if available
        let businessData
        try {
          businessData = JSON.parse(notes)
        } catch {
          businessData = {
            businessName: formData.businessName,
            businessType: formData.businessType,
            monthlyRevenue: formData.monthlyRevenue,
            mainChallenges: formData.mainChallenges,
            experienceLevel: formData.experienceLevel,
            preferredCategories: formData.preferredCategories,
            registrationDate: new Date().toISOString()
          }
        }

        setClient({
          id: response.data.user.id,
          name: response.data.user.name,
          email: response.data.user.email,
          businessData: businessData
        })
      } else {
        throw new Error(response.error || 'Error al registrar cliente')
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error al registrar cliente'
      setError(errorMessage)
      setChatError(errorMessage)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/5 flex items-center justify-center p-4">
      <div className="w-full max-w-3xl">
        <Button 
          variant="ghost" 
          onClick={onBack}
          className="mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Volver al login
        </Button>
        
        <div className="bg-card rounded-2xl shadow-xl p-8 border border-border">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-gradient-to-br from-primary to-primary/80 rounded-full flex items-center justify-center mx-auto mb-4">
              <UserPlus className="w-8 h-8 text-primary-foreground" />
            </div>
            <h1 className="text-3xl font-bold mb-2">Registro de Cliente</h1>
            <p className="text-muted-foreground">
              Completa tu perfil para recibir asistencia personalizada
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Basic Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Nombre Completo *
                </label>
                <Input
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  placeholder="Tu nombre completo"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">
                  Email *
                </label>
                <Input
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  placeholder="tu@email.com"
                  required
                />
              </div>
            </div>

            {/* Authentication Info */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Nombre de Usuario *
                </label>
                <Input
                  value={formData.username}
                  onChange={(e) => handleInputChange('username', e.target.value)}
                  placeholder="usuario123"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">
                  Contraseña *
                </label>
                <Input
                  type="password"
                  value={formData.password}
                  onChange={(e) => handleInputChange('password', e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">
                  Confirmar Contraseña *
                </label>
                <Input
                  type="password"
                  value={formData.confirmPassword}
                  onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
                  placeholder="Repite tu contraseña"
                  required
                />
              </div>
            </div>

          {/* Business Info */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nombre del Negocio *
            </label>
            <Input
              value={formData.businessName}
              onChange={(e) => handleInputChange('businessName', e.target.value)}
              placeholder="Nombre de tu tienda/negocio"
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Tipo de Negocio
              </label>
              <select
                value={formData.businessType}
                onChange={(e) => handleInputChange('businessType', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Selecciona...</option>
                {BUSINESS_TYPES.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Ingresos Mensuales
              </label>
              <select
                value={formData.monthlyRevenue}
                onChange={(e) => handleInputChange('monthlyRevenue', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Selecciona...</option>
                {REVENUE_RANGES.map(range => (
                  <option key={range} value={range}>{range}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Experience Level */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Nivel de Experiencia
            </label>
            <div className="grid grid-cols-2 gap-2">
              {EXPERIENCE_LEVELS.map(level => (
                <label key={level} className="flex items-center">
                  <input
                    type="radio"
                    name="experienceLevel"
                    value={level}
                    checked={formData.experienceLevel === level}
                    onChange={(e) => handleInputChange('experienceLevel', e.target.value)}
                    className="mr-2"
                  />
                  <span className="text-sm">{level}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Main Challenges */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Principales Desafíos (selecciona hasta 3)
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-32 overflow-y-auto">
              {MAIN_CHALLENGES.map(challenge => (
                <label key={challenge} className="flex items-center">
                  <input
                    type="checkbox"
                    checked={formData.mainChallenges.includes(challenge)}
                    onChange={(e) => handleArrayChange('mainChallenges', challenge, e.target.checked)}
                    disabled={!formData.mainChallenges.includes(challenge) && formData.mainChallenges.length >= 3}
                    className="mr-2"
                  />
                  <span className="text-sm">{challenge}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Preferred Categories */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Categorías de Interés
            </label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 max-h-32 overflow-y-auto">
              {CATEGORIES.map(category => (
                <label key={category} className="flex items-center">
                  <input
                    type="checkbox"
                    checked={formData.preferredCategories.includes(category)}
                    onChange={(e) => handleArrayChange('preferredCategories', category, e.target.checked)}
                    className="mr-2"
                  />
                  <span className="text-xs">{category}</span>
                </label>
              ))}
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-md p-3">
              <p className="text-red-600 text-sm">{error}</p>
            </div>
          )}

            <div className="flex gap-3 pt-4">
              <Button
                type="submit"
                disabled={isLoading}
                isLoading={isLoading}
                className="w-full"
                size="lg"
              >
                {isLoading ? 'Registrando...' : 'Completar Registro'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

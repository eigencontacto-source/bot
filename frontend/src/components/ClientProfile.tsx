import { useChatStore } from '../store/chatStore'
import { User, Building2, TrendingUp, Target, Star, Calendar } from 'lucide-react'

export default function ClientProfile() {
  const { client } = useChatStore()

  if (!client) return null

  const businessData = client.businessData

  return (
    <div className="bg-card border border-border rounded-lg p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3 pb-4 border-b border-border">
        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center">
          <User className="w-6 h-6 text-primary-foreground" />
        </div>
        <div>
          <h3 className="font-semibold text-lg">{client.name}</h3>
          <p className="text-sm text-muted-foreground">{client.email}</p>
        </div>
      </div>

      {/* Business Information */}
      {businessData && (
        <div className="space-y-4">
          {/* Business Name & Type */}
          {businessData.businessName && (
            <div className="flex items-start gap-3">
              <Building2 className="w-5 h-5 text-primary mt-0.5" />
              <div>
                <p className="text-sm text-muted-foreground">Negocio</p>
                <p className="font-medium">{businessData.businessName}</p>
                {businessData.businessType && (
                  <p className="text-sm text-muted-foreground mt-1">
                    {businessData.businessType}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Monthly Revenue */}
          {businessData.monthlyRevenue && (
            <div className="flex items-start gap-3">
              <TrendingUp className="w-5 h-5 text-primary mt-0.5" />
              <div>
                <p className="text-sm text-muted-foreground">Ingresos Mensuales</p>
                <p className="font-medium">{businessData.monthlyRevenue}</p>
              </div>
            </div>
          )}

          {/* Experience Level */}
          {businessData.experienceLevel && (
            <div className="flex items-start gap-3">
              <Star className="w-5 h-5 text-primary mt-0.5" />
              <div>
                <p className="text-sm text-muted-foreground">Nivel de Experiencia</p>
                <p className="font-medium">{businessData.experienceLevel}</p>
              </div>
            </div>
          )}

          {/* Main Challenges */}
          {businessData.mainChallenges && businessData.mainChallenges.length > 0 && (
            <div className="flex items-start gap-3">
              <Target className="w-5 h-5 text-primary mt-0.5" />
              <div className="flex-1">
                <p className="text-sm text-muted-foreground mb-2">Principales Desafíos</p>
                <div className="flex flex-wrap gap-2">
                  {businessData.mainChallenges.map((challenge) => (
                    <span
                      key={challenge}
                      className="px-3 py-1 bg-primary/10 text-primary text-xs rounded-full"
                    >
                      {challenge}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Preferred Categories */}
          {businessData.preferredCategories && businessData.preferredCategories.length > 0 && (
            <div className="pt-2 border-t border-border">
              <p className="text-sm text-muted-foreground mb-2">
                Categorías de Interés
              </p>
              <div className="flex flex-wrap gap-2">
                {businessData.preferredCategories.map((category) => (
                  <span
                    key={category}
                    className="px-3 py-1 bg-secondary/10 text-secondary-foreground text-xs rounded-full"
                  >
                    {category}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Registration Date */}
          {businessData.registrationDate && (
            <div className="pt-2 border-t border-border flex items-center gap-2 text-xs text-muted-foreground">
              <Calendar className="w-4 h-4" />
              <span>
                Registrado el {new Date(businessData.registrationDate).toLocaleDateString('es-ES', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

import { useState, useEffect } from 'react'
import { useChatStore } from '../store/chatStore'
import { Calendar, CheckCircle, User, TrendingUp } from 'lucide-react'
import api from '../lib/api'
import type { ClientSession } from '../types'

export default function ClientSessionHistory() {
  const { client } = useChatStore()
  const [sessions, setSessions] = useState<ClientSession[]>([])
  const [loading, setLoading] = useState(false)
  const [showAll, setShowAll] = useState(false)

  useEffect(() => {
    // Try to load from businessData first
    if (client?.businessData?.sessions) {
      setSessions(client.businessData.sessions)
    } else {
      // Fetch from API
      fetchSessions()
    }
  }, [client])

  const fetchSessions = async () => {
    try {
      setLoading(true)
      const response = await api.get('/clients/sessions?limit=10')
      if (response.data.success && response.data.data?.sessions) {
        setSessions(response.data.data.sessions)
      }
    } catch (error) {
      console.error('Error fetching sessions:', error)
    } finally {
      setLoading(false)
    }
  }

  if (!client || loading) {
    return null
  }

  if (!sessions || sessions.length === 0) {
    return (
      <div className="bg-card border rounded-lg p-6">
        <h3 className="text-lg font-semibold flex items-center gap-2 mb-2">
          <Calendar className="w-5 h-5 text-primary" />
          Historial de Sesiones
        </h3>
        <p className="text-sm text-muted-foreground">
          No hay sesiones registradas aún.
        </p>
      </div>
    )
  }

  const displaySessions = showAll ? sessions : sessions.slice(0, 5)

  return (
    <div className="bg-card border rounded-lg p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <Calendar className="w-5 h-5 text-primary" />
          Historial de Sesiones
        </h3>
        <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded">
          {sessions.length} sesiones
        </span>
      </div>

      <div className="space-y-4 max-h-[600px] overflow-y-auto">
        {displaySessions.map((session, index) => (
          <div 
            key={index} 
            className="border-l-2 border-primary/30 pl-4 py-2 hover:border-primary/60 transition-colors"
          >
            {/* Session Header */}
            <div className="flex items-center gap-2 mb-2">
              <span className="text-sm font-medium text-primary">
                {new Date(session.date).toLocaleDateString('es-ES', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric'
                })}
              </span>
              {session.advisor && (
                <span className="text-xs bg-secondary/10 px-2 py-0.5 rounded flex items-center gap-1">
                  <User className="w-3 h-3" />
                  {session.advisor}
                </span>
              )}
            </div>

            {/* Session Notes */}
            <div className="text-sm text-foreground mb-2 leading-relaxed space-y-1">
              {Array.isArray(session.notes) ? (
                session.notes.map((note, i) => (
                  <p key={i} className="flex gap-2">
                    <span className="text-primary">•</span>
                    <span className="flex-1">{note}</span>
                  </p>
                ))
              ) : (
                <p>{session.notes}</p>
              )}
            </div>

            {/* Topics */}
            {session.topics && session.topics.length > 0 && (
              <div className="flex flex-wrap gap-1 mb-2">
                {session.topics.map(topic => (
                  <span 
                    key={topic} 
                    className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded"
                  >
                    {topic}
                  </span>
                ))}
              </div>
            )}

            {/* Commitments */}
            {session.commitments && session.commitments.length > 0 && (
              <div className="mt-2 space-y-1 bg-orange-50 dark:bg-orange-900/10 border border-orange-200 dark:border-orange-800 rounded p-2">
                <div className="flex items-center gap-1 text-xs font-medium text-orange-700 dark:text-orange-400 mb-1">
                  <TrendingUp className="w-3 h-3" />
                  Compromisos:
                </div>
                {session.commitments.map((commitment, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs text-orange-600 dark:text-orange-400">
                    <CheckCircle className="w-3 h-3 mt-0.5 flex-shrink-0" />
                    <span>{commitment}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {sessions.length > 5 && (
        <button
          onClick={() => setShowAll(!showAll)}
          className="w-full text-sm text-primary hover:underline py-2"
        >
          {showAll ? 'Ver menos' : `Ver todas las sesiones (${sessions.length})`}
        </button>
      )}
    </div>
  )
}

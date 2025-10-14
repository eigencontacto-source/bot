import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card'
import { ScrollArea } from './ui/scroll-area'
import { Separator } from './ui/separator'
import Button from './Button'
import { 
  Users, 
  FolderOpen, 
  FileText, 
  Database, 
  MessageSquare, 
  Activity,
  ArrowLeft,
  TrendingUp,
  Clock
} from 'lucide-react'
import { 
  getAdminStats, 
  getAllClients, 
  getAllCategories, 
  type AdminStats, 
  type Client, 
  type Category 
} from '../lib/adminApi'
import { formatTime } from '../lib/utils'

interface AdminDashboardProps {
  onBack: () => void
}

export default function AdminDashboard({ onBack }: AdminDashboardProps) {
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [clients, setClients] = useState<Client[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'overview' | 'clients' | 'categories'>('overview')

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const [statsResponse, clientsResponse, categoriesResponse] = await Promise.all([
        getAdminStats(),
        getAllClients(),
        getAllCategories()
      ])
      
      if (statsResponse.success) {
        setStats(statsResponse.data)
      }
      if (clientsResponse.success) {
        setClients(clientsResponse.data.clients)
      }
      if (categoriesResponse.success) {
        setCategories(categoriesResponse.data.categories)
      }
    } catch (error) {
      console.error('Error loading admin data:', error)
    } finally {
      setLoading(false)
    }
  }

  const StatCard = ({ icon: Icon, title, value, subtitle, color }: any) => (
    <Card className="hover:shadow-lg transition-shadow">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground mb-1">{title}</p>
            <h3 className="text-3xl font-bold">{value}</h3>
            {subtitle && <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>}
          </div>
          <div className={`p-3 rounded-full bg-${color}-500/10`}>
            <Icon className={`w-6 h-6 text-${color}-500`} />
          </div>
        </div>
      </CardContent>
    </Card>
  )

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/5 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <Button variant="ghost" onClick={onBack} className="mb-4">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Volver
          </Button>
          
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold mb-2">Panel de Administración</h1>
              <p className="text-muted-foreground">
                Gestiona clientes, documentos y monitorea el sistema
              </p>
            </div>
            <Button onClick={loadData} variant="outline">
              <Activity className="w-4 h-4 mr-2" />
              Actualizar
            </Button>
          </div>
        </div>

        <Separator className="mb-6" />

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          <Button
            variant={activeTab === 'overview' ? 'default' : 'outline'}
            onClick={() => setActiveTab('overview')}
          >
            Resumen
          </Button>
          <Button
            variant={activeTab === 'clients' ? 'default' : 'outline'}
            onClick={() => setActiveTab('clients')}
          >
            <Users className="w-4 h-4 mr-2" />
            Clientes ({clients.length})
          </Button>
          <Button
            variant={activeTab === 'categories' ? 'default' : 'outline'}
            onClick={() => setActiveTab('categories')}
          >
            <FolderOpen className="w-4 h-4 mr-2" />
            Categorías ({categories.length})
          </Button>
        </div>

        {loading ? (
          <Card>
            <CardContent className="p-12 text-center">
              <Activity className="w-8 h-8 animate-spin text-primary mx-auto mb-4" />
              <p className="text-muted-foreground">Cargando datos...</p>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Overview Tab */}
            {activeTab === 'overview' && stats && (
              <div className="space-y-6">
                {/* Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <StatCard
                    icon={Users}
                    title="Clientes"
                    value={stats.clients.total}
                    subtitle={`${stats.clients.active} activos`}
                    color="blue"
                  />
                  <StatCard
                    icon={FolderOpen}
                    title="Categorías"
                    value={stats.categories}
                    subtitle="Temas disponibles"
                    color="green"
                  />
                  <StatCard
                    icon={FileText}
                    title="Documentos"
                    value={stats.documents}
                    subtitle={`${stats.embeddings} embeddings`}
                    color="purple"
                  />
                  <StatCard
                    icon={MessageSquare}
                    title="Mensajes"
                    value={stats.messages}
                    subtitle={`${stats.sessions} sesiones`}
                    color="orange"
                  />
                </div>

                {/* Recent Activity */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <TrendingUp className="w-5 h-5" />
                      Actividad Reciente
                    </CardTitle>
                    <CardDescription>
                      {stats.recentSessionsCount} sesiones en los últimos 7 días
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                        <div className="flex items-center gap-3">
                          <Database className="w-5 h-5 text-primary" />
                          <div>
                            <p className="font-medium">Sistema Operativo</p>
                            <p className="text-sm text-muted-foreground">
                              Todos los servicios funcionando correctamente
                            </p>
                          </div>
                        </div>
                        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Clients Tab */}
            {activeTab === 'clients' && (
              <Card>
                <CardHeader>
                  <CardTitle>Lista de Clientes</CardTitle>
                  <CardDescription>
                    {clients.length} clientes registrados en el sistema
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-[600px]">
                    <div className="space-y-2">
                      {clients.map((client) => (
                        <div
                          key={client.id}
                          className="flex items-center justify-between p-4 border border-border rounded-lg hover:bg-muted/50 transition-colors"
                        >
                          <div className="flex-1">
                            <div className="flex items-center gap-3">
                              <div>
                                <h4 className="font-semibold">{client.name}</h4>
                                <p className="text-sm text-muted-foreground">{client.email}</p>
                                <p className="text-xs text-muted-foreground mt-1">
                                  ID: {client.client_identifier}
                                </p>
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <span
                              className={`px-2 py-1 rounded-full text-xs font-medium ${
                                client.status === 'active'
                                  ? 'bg-green-500/10 text-green-500'
                                  : 'bg-gray-500/10 text-gray-500'
                              }`}
                            >
                              {client.status === 'active' ? 'Activo' : 'Inactivo'}
                            </span>
                            <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {formatTime(client.created_at)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            )}

            {/* Categories Tab */}
            {activeTab === 'categories' && (
              <Card>
                <CardHeader>
                  <CardTitle>Categorías de Conocimiento</CardTitle>
                  <CardDescription>
                    {categories.length} categorías con documentos disponibles
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {categories.map((category) => (
                      <Card key={category.id}>
                        <CardContent className="p-6">
                          <div className="flex items-start justify-between">
                            <div>
                              <h4 className="font-semibold mb-2">{category.name}</h4>
                              {category.description && (
                                <p className="text-sm text-muted-foreground mb-3">
                                  {category.description}
                                </p>
                              )}
                              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <FileText className="w-4 h-4" />
                                <span>{category.documentCount} documentos</span>
                              </div>
                            </div>
                            <FolderOpen className="w-8 h-8 text-primary/30" />
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>
    </div>
  )
}

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card'
import { ScrollArea } from './ui/scroll-area'
import { Separator } from './ui/separator'
import { Label } from './ui/label'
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
  Clock,
  Shield,
  Lock,
  Unlock,
  Check
} from 'lucide-react'
import { 
  getAdminStats, 
  getAllClients, 
  getAllCategories,
  getClientCategories,
  updateClientCategories,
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
  const [activeTab, setActiveTab] = useState<'overview' | 'clients' | 'categories' | 'permissions'>('overview')
  const [selectedClient, setSelectedClient] = useState<Client | null>(null)
  const [clientCategories, setClientCategories] = useState<any>(null)
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([])
  const [saving, setSaving] = useState(false)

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
          <Button
            variant={activeTab === 'permissions' ? 'default' : 'outline'}
            onClick={() => setActiveTab('permissions')}
          >
            <Shield className="w-4 h-4 mr-2" />
            Permisos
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

            {/* Permissions Tab */}
            {activeTab === 'permissions' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Client List */}
                <Card>
                  <CardHeader>
                    <CardTitle>Seleccionar Cliente</CardTitle>
                    <CardDescription>
                      Haz clic en un cliente para gestionar sus permisos de categorías
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-[600px]">
                      <div className="space-y-2">
                        {clients.map((client) => (
                          <div
                            key={client.id}
                            onClick={async () => {
                              setSelectedClient(client)
                              try {
                                const response = await getClientCategories(client.id)
                                if (response.success) {
                                  setClientCategories(response.data)
                                  setSelectedCategoryIds(
                                    response.data.hasRestrictions
                                      ? response.data.accessibleCategories.map((c: Category) => c.id)
                                      : []
                                  )
                                }
                              } catch (error) {
                                console.error('Error loading client categories:', error)
                              }
                            }}
                            className={`p-4 border rounded-lg cursor-pointer transition-all ${
                              selectedClient?.id === client.id
                                ? 'border-primary bg-primary/5'
                                : 'border-border hover:bg-muted/50'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <div>
                                <h4 className="font-semibold">{client.name}</h4>
                                <p className="text-sm text-muted-foreground">{client.email}</p>
                              </div>
                              {selectedClient?.id === client.id && (
                                <Check className="w-5 h-5 text-primary" />
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>

                {/* Category Access Management */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Shield className="w-5 h-5" />
                      Gestión de Acceso
                    </CardTitle>
                    <CardDescription>
                      {selectedClient
                        ? `Configurar permisos de categorías para ${selectedClient.name}`
                        : 'Selecciona un cliente para comenzar'}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {!selectedClient ? (
                      <div className="flex flex-col items-center justify-center h-[500px] text-center">
                        <Shield className="w-16 h-16 text-muted-foreground/30 mb-4" />
                        <p className="text-muted-foreground">
                          Selecciona un cliente de la lista para gestionar sus permisos
                        </p>
                      </div>
                    ) : clientCategories ? (
                      <div className="space-y-4">
                        {/* Access Mode Toggle */}
                        <div className="p-4 bg-muted rounded-lg">
                          <div className="flex items-center gap-3 mb-2">
                            {selectedCategoryIds.length === 0 ? (
                              <Unlock className="w-5 h-5 text-green-500" />
                            ) : (
                              <Lock className="w-5 h-5 text-orange-500" />
                            )}
                            <div>
                              <p className="font-medium">
                                {selectedCategoryIds.length === 0
                                  ? 'Acceso Total (Sin Restricciones)'
                                  : `Acceso Restringido (${selectedCategoryIds.length} categorías)`}
                              </p>
                              <p className="text-sm text-muted-foreground">
                                {selectedCategoryIds.length === 0
                                  ? 'El cliente puede acceder a todas las categorías'
                                  : 'El cliente solo puede acceder a las categorías seleccionadas'}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Category Selection */}
                        <div className="space-y-2">
                          <div className="flex items-center justify-between mb-2">
                            <Label className="text-sm font-medium">Categorías Disponibles</Label>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                if (selectedCategoryIds.length === 0) {
                                  // Select all
                                  setSelectedCategoryIds(categories.map(c => c.id))
                                } else {
                                  // Deselect all
                                  setSelectedCategoryIds([])
                                }
                              }}
                            >
                              {selectedCategoryIds.length === 0 ? 'Seleccionar Todas' : 'Desmarcar Todas'}
                            </Button>
                          </div>

                          <ScrollArea className="h-[300px]">
                            <div className="space-y-2">
                              {categories.map((category) => {
                                const isSelected = selectedCategoryIds.includes(category.id)
                                return (
                                  <div
                                    key={category.id}
                                    onClick={() => {
                                      if (isSelected) {
                                        setSelectedCategoryIds(prev => prev.filter(id => id !== category.id))
                                      } else {
                                        setSelectedCategoryIds(prev => [...prev, category.id])
                                      }
                                    }}
                                    className={`p-3 border rounded-lg cursor-pointer transition-all ${
                                      isSelected
                                        ? 'border-primary bg-primary/5'
                                        : 'border-border hover:bg-muted/50'
                                    }`}
                                  >
                                    <div className="flex items-center justify-between">
                                      <div className="flex items-center gap-3">
                                        <div
                                          className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
                                            isSelected
                                              ? 'border-primary bg-primary'
                                              : 'border-border'
                                          }`}
                                        >
                                          {isSelected && <Check className="w-3 h-3 text-white" />}
                                        </div>
                                        <div>
                                          <p className="font-medium">{category.name}</p>
                                          {category.description && (
                                            <p className="text-xs text-muted-foreground">
                                              {category.description}
                                            </p>
                                          )}
                                        </div>
                                      </div>
                                      <span className="text-xs text-muted-foreground">
                                        {category.documentCount} docs
                                      </span>
                                    </div>
                                  </div>
                                )
                              })}
                            </div>
                          </ScrollArea>
                        </div>

                        {/* Save Button */}
                        <div className="flex gap-2">
                          <Button
                            className="flex-1"
                            onClick={async () => {
                              try {
                                setSaving(true)
                                await updateClientCategories(selectedClient.id, selectedCategoryIds)
                                // Reload data
                                const response = await getClientCategories(selectedClient.id)
                                if (response.success) {
                                  setClientCategories(response.data)
                                }
                                alert('Permisos actualizados exitosamente')
                              } catch (error) {
                                console.error('Error saving permissions:', error)
                                alert('Error al guardar permisos')
                              } finally {
                                setSaving(false)
                              }
                            }}
                            disabled={saving}
                          >
                            {saving ? 'Guardando...' : 'Guardar Cambios'}
                          </Button>
                          <Button
                            variant="outline"
                            onClick={() => {
                              setSelectedClient(null)
                              setClientCategories(null)
                              setSelectedCategoryIds([])
                            }}
                          >
                            Cancelar
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-center h-[500px]">
                        <Activity className="w-8 h-8 animate-spin text-primary" />
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

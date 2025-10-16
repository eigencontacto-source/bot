import { useState } from 'react'
import { useChatStore } from './store/chatStore'
import LoginScreen from './components/LoginScreen'
import ChatInterface from './components/ChatInterface'
import AdminDashboard from './components/AdminDashboard'
import ClientSessionHistory from './components/ClientSessionHistory'
import { LogOut, Shield, History } from 'lucide-react'
import Button from './components/Button'

function App() {
  const { client, clearChat } = useChatStore()
  const [showAdmin, setShowAdmin] = useState(false)
  const [showHistory, setShowHistory] = useState(true)

  const handleLogout = () => {
    if (confirm('¿Estás seguro que deseas cerrar sesión?')) {
      clearChat()
      setShowAdmin(false)
    }
  }

  if (!client) {
    return <LoginScreen />
  }

  if (showAdmin) {
    return <AdminDashboard onBack={() => setShowAdmin(false)} />
  }

  return (
    <div className="h-screen flex flex-col">
      {/* Top Bar with Logout */}
      <div className="flex items-center justify-between px-4 py-2 bg-card border-b border-border">
        <div className="text-sm text-muted-foreground">
          Sesión: <span className="font-medium text-foreground">{client.name}</span>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowHistory(!showHistory)}
            className="text-muted-foreground hover:text-primary"
          >
            <History className="w-4 h-4 mr-2" />
            {showHistory ? 'Ocultar Historial' : 'Ver Historial'}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowAdmin(true)}
            className="text-muted-foreground hover:text-primary"
          >
            <Shield className="w-4 h-4 mr-2" />
            Admin
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            className="text-muted-foreground hover:text-destructive"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Cerrar Sesión
          </Button>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-hidden flex">
        {/* Chat Interface */}
        <div className="flex-1 overflow-hidden">
          <ChatInterface />
        </div>
        
        {/* Session History Sidebar */}
        {showHistory && (
          <div className="w-96 border-l border-border bg-card/50 overflow-hidden">
            <ClientSessionHistory />
          </div>
        )}
      </div>
    </div>
  )
}

export default App

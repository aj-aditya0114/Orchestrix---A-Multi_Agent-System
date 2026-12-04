import { useCallback } from 'react'
import Header from './components/Header/Header'
import AgentSidebar from './components/AgentSidebar/AgentSidebar'
import ChatArea from './components/ChatArea/ChatArea'
import ChatInput from './components/ChatInput/ChatInput'
import ExecutionHistory from './components/ExecutionHistory/ExecutionHistory'
import { useAgents } from './hooks/useAgents'
import { useChat } from './hooks/useChat'
import { useTheme } from './hooks/useTheme'
import { useAuth } from './hooks/useAuth'
import { useChatHistory } from './hooks/useChatHistory'
import './App.css'

export default function App() {
  const { theme, toggleTheme } = useTheme()
  const { user, handleCredentialResponse, logout } = useAuth()
  const { grouped, upsertSession, deleteSession } = useChatHistory()

  const {
    agents,
    loading: agentsLoading,
    error: agentsError,
    selectedAgent,
    setSelectedAgent,
  } = useAgents()

  const {
    sessionId,
    messages,
    isLoading,
    executionHistory,
    sendMessage,
    newChat,
    loadSession,
  } = useChat({ onSessionUpdate: upsertSession })

  const handleSelectSession = useCallback((sess) => {
    loadSession(sess)
  }, [loadSession])

  const handleNewChat = useCallback(() => {
    newChat()
  }, [newChat])

  return (
    <div className="app">
      <Header theme={theme} onToggleTheme={toggleTheme} />

      <div className="app-body">
        <AgentSidebar
          /* chat history */
          grouped={grouped}
          activeSessionId={sessionId}
          onSelectSession={handleSelectSession}
          onDeleteSession={deleteSession}
          onNewChat={handleNewChat}
          /* agents */
          agents={agents}
          selectedAgent={selectedAgent}
          onSelectAgent={setSelectedAgent}
          loading={agentsLoading}
          error={agentsError}
          /* auth */
          user={user}
          onCredentialResponse={handleCredentialResponse}
          onLogout={logout}
        />

        <main className="chat-container">
          <ChatArea messages={messages} isLoading={isLoading} />
          <ChatInput
            onSend={sendMessage}
            isLoading={isLoading}
            selectedAgent={selectedAgent}
          />
        </main>
      </div>

      <ExecutionHistory history={executionHistory} />
    </div>
  )
}

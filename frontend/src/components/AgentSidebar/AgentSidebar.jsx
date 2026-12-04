import { useState, useRef, useCallback } from 'react'
import UserWidget from '../UserWidget/UserWidget'
import './AgentSidebar.css'

/* ══════════════════════════════════════
   Helpers
══════════════════════════════════════ */
function frameworkClass(fw) {
  const f = (fw || '').toLowerCase()
  if (f.includes('langgraph')) return 'framework-langgraph'
  if (f.includes('langchain')) return 'framework-langchain'
  if (f.includes('crew'))      return 'framework-crewai'
  if (f.includes('http'))      return 'framework-http'
  return 'framework-default'
}
function frameworkLabel(fw) {
  const f = (fw || '').toLowerCase()
  if (f.includes('langgraph')) return 'LangGraph'
  if (f.includes('langchain')) return 'LangChain'
  if (f.includes('crew'))      return 'CrewAI'
  if (f.includes('http'))      return 'HTTP'
  return fw || 'Unknown'
}
function truncate(str, n = 36) {
  if (!str) return 'Untitled'
  return str.length > n ? str.slice(0, n) + '…' : str
}

/* ══════════════════════════════════════
   Chat history item
══════════════════════════════════════ */
function HistoryItem({ session, isActive, onSelect, onDelete }) {
  const [hover, setHover] = useState(false)

  return (
    <div
      className={`hist-item${isActive ? ' active' : ''}`}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onClick={() => onSelect(session)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onSelect(session)}
    >
      <svg className="hist-item-icon" viewBox="0 0 24 24" fill="none"
           stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
      <span className="hist-item-title">{truncate(session.title)}</span>
      {hover && (
        <button
          className="hist-item-delete"
          onClick={(e) => { e.stopPropagation(); onDelete(session.id) }}
          title="Delete"
          aria-label="Delete session"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
               strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6l-1 14H6L5 6" />
            <path d="M10 11v6M14 11v6" />
            <path d="M9 6V4h6v2" />
          </svg>
        </button>
      )}
    </div>
  )
}

/* ══════════════════════════════════════
   Skeleton agent card
══════════════════════════════════════ */
function SkeletonCard() {
  return (
    <div className="agent-skeleton">
      <div className="skeleton-line title" />
      <div className="skeleton-line medium" />
      <div className="skeleton-line long" />
    </div>
  )
}

/* ══════════════════════════════════════
   Agent card
══════════════════════════════════════ */
function AgentCard({ agent, isSelected, onSelect }) {
  return (
    <div
      className={`agent-card${isSelected ? ' selected' : ''}`}
      onClick={() => onSelect(agent)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onSelect(agent)}
      aria-pressed={isSelected}
    >
      <div className="agent-card-top">
        <div className="agent-card-name-row">
          <span className="agent-name">{agent.name || agent.agent_id}</span>
        </div>
        <div className="agent-card-badges">
          <span className={`framework-badge ${frameworkClass(agent.framework)}`}>
            {frameworkLabel(agent.framework)}
          </span>
          <span
            className={`availability-dot ${agent.available ? 'available' : 'unavailable'}`}
            title={agent.available ? 'Available' : 'Unavailable'}
          />
        </div>
      </div>
      {agent.description && (
        <p className="agent-description">{agent.description}</p>
      )}
      {agent.tags && agent.tags.length > 0 && (
        <div className="agent-tags">
          {agent.tags.slice(0, 4).map((tag) => (
            <span key={tag} className="agent-tag">#{tag}</span>
          ))}
        </div>
      )}
    </div>
  )
}

/* ══════════════════════════════════════
   Main Sidebar
══════════════════════════════════════ */
export default function AgentSidebar({
  /* chat history */
  grouped,
  activeSessionId,
  onSelectSession,
  onDeleteSession,
  /* new chat */
  onNewChat,
  /* agents */
  agents,
  selectedAgent,
  onSelectAgent,
  loading,
  error,
  /* auth */
  user,
  onCredentialResponse,
  onLogout,
}) {
  const [agentsOpen, setAgentsOpen] = useState(false)
  const [agentQuery, setAgentQuery] = useState('')

  const hasHistory = grouped && grouped.length > 0

  const filteredAgents = agents.filter((a) => {
    const q = agentQuery.toLowerCase()
    return (
      (a.name        || '').toLowerCase().includes(q) ||
      (a.agent_id    || '').toLowerCase().includes(q) ||
      (a.description || '').toLowerCase().includes(q) ||
      (a.tags || []).some((t) => t.toLowerCase().includes(q))
    )
  })

  return (
    <aside className="sidebar">

      {/* ── New Chat button ── */}
      <div className="sidebar-topbar">
        <div className="sidebar-brand-mini">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
               strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2L2 7l10 5 10-5-10-5z"/>
            <path d="M2 17l10 5 10-5"/>
            <path d="M2 12l10 5 10-5"/>
          </svg>
        </div>
        <button className="new-chat-btn" onClick={onNewChat}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
               strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5"  y1="12" x2="19" y2="12" />
          </svg>
          New chat
        </button>
      </div>

      {/* ── Scrollable body ── */}
      <div className="sidebar-scroll">

        {/* ── Chat History ── */}
        {hasHistory && (
          <div className="sidebar-section">
            {grouped.map(([label, sessions]) => (
              <div key={label} className="hist-group">
                <span className="hist-group-label">{label}</span>
                {sessions.map((s) => (
                  <HistoryItem
                    key={s.id}
                    session={s}
                    isActive={s.id === activeSessionId}
                    onSelect={onSelectSession}
                    onDelete={onDeleteSession}
                  />
                ))}
              </div>
            ))}
          </div>
        )}

        {!hasHistory && (
          <div className="sidebar-no-history">
            No conversations yet.<br />Start chatting to build history.
          </div>
        )}

        {/* ── Agents section (collapsible) ── */}
        <div className="sidebar-section agents-section">
          <button
            className="section-toggle"
            onClick={() => setAgentsOpen((v) => !v)}
            aria-expanded={agentsOpen}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
                 strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                 className="section-toggle-icon">
              <circle cx="12" cy="8"  r="4" />
              <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" />
            </svg>
            <span>Agents</span>
            {!loading && !error && (
              <span className="section-count">{agents.length}</span>
            )}
            <svg
              className={`chevron-mini${agentsOpen ? ' open' : ''}`}
              viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </button>

          {agentsOpen && (
            <div className="agents-panel">
              {/* search */}
              {!loading && !error && agents.length > 0 && (
                <div className="sidebar-search">
                  <svg className="sidebar-search-icon" viewBox="0 0 24 24"
                       fill="none" stroke="currentColor" strokeWidth="2"
                       strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="8"/>
                    <line x1="21" y1="21" x2="16.65" y2="16.65"/>
                  </svg>
                  <input
                    type="text"
                    placeholder="Search agents…"
                    value={agentQuery}
                    onChange={(e) => setAgentQuery(e.target.value)}
                  />
                </div>
              )}

              {loading && [0,1,2].map((i) => <SkeletonCard key={i} />)}

              {!loading && error && (
                <div className="sidebar-error">
                  <span>⚠ Failed to load agents</span>
                  <span style={{ display:'block', marginTop:3, fontSize:11 }}>{error}</span>
                </div>
              )}

              {!loading && !error && agents.length === 0 && (
                <div className="sidebar-empty">No agents registered</div>
              )}

              {!loading && !error && agents.length > 0 && filteredAgents.length === 0 && (
                <div className="sidebar-empty">No agents match "{agentQuery}"</div>
              )}

              {!loading && !error && filteredAgents.map((agent) => (
                <AgentCard
                  key={agent.agent_id}
                  agent={agent}
                  isSelected={selectedAgent?.agent_id === agent.agent_id}
                  onSelect={onSelectAgent}
                />
              ))}
            </div>
          )}
        </div>

      </div>{/* end sidebar-scroll */}

      {/* ── User widget pinned at bottom ── */}
      <UserWidget
        user={user}
        onCredentialResponse={onCredentialResponse}
        onLogout={onLogout}
      />
    </aside>
  )
}

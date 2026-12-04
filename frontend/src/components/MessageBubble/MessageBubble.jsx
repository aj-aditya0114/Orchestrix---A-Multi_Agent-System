import './MessageBubble.css'

function formatTime(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  return d.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

/* Very lightweight formatter: bold **text** and inline `code` */
function renderText(content) {
  if (!content) return null
  // Split by bold markers and inline code
  const parts = content.split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i}>{part.slice(2, -2)}</strong>
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={i} style={{
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: '0.88em',
          background: 'rgba(124,58,237,0.15)',
          border: '1px solid rgba(124,58,237,0.25)',
          borderRadius: 4,
          padding: '1px 5px',
        }}>
          {part.slice(1, -1)}
        </code>
      )
    }
    return part
  })
}

export default function MessageBubble({ message }) {
  const { role, content, agentsUsed, taskId, timestamp, isError } = message

  if (role === 'user') {
    return (
      <div className="message-wrapper user">
        <div className="message-bubble user">
          <p className="message-text">{renderText(content)}</p>
          <div className="message-footer">
            <span className="message-time">{formatTime(timestamp)}</span>
          </div>
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="message-wrapper assistant">
        <div className="message-bubble error">
          <div className="error-label">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
            </svg>
            Error
          </div>
          <p className="message-text">{content}</p>
          <span className="message-time" style={{ marginTop: 7 }}>
            {formatTime(timestamp)}
          </span>
        </div>
      </div>
    )
  }

  return (
    <div className="message-wrapper assistant">
      <div className="message-bubble assistant">
        <p className="message-text">{renderText(content)}</p>

        {((agentsUsed && agentsUsed.length > 0) || taskId) && (
          <div className="message-footer">
            {agentsUsed && agentsUsed.length > 0 && (
              <div className="message-footer-row">
                <span className="agents-label">via</span>
                {agentsUsed.map((a) => (
                  <span key={a} className="agent-badge">{a}</span>
                ))}
              </div>
            )}

            {taskId && (
              <div className="message-footer-row">
                <span className="agents-label">task</span>
                <span className="task-id-chip" title={taskId}>{taskId}</span>
              </div>
            )}

            <span className="message-time">{formatTime(timestamp)}</span>
          </div>
        )}

        {!((agentsUsed && agentsUsed.length > 0) || taskId) && (
          <span className="message-time" style={{ marginTop: 7 }}>
            {formatTime(timestamp)}
          </span>
        )}
      </div>
    </div>
  )
}

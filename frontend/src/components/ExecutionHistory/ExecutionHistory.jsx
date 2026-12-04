import { useState } from 'react'
import './ExecutionHistory.css'

function formatTs(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  const h = String(d.getHours()).padStart(2, '0')
  const m = String(d.getMinutes()).padStart(2, '0')
  const s = String(d.getSeconds()).padStart(2, '0')
  return `${h}:${m}:${s}`
}

function truncate(str, len = 22) {
  if (!str) return '—'
  return str.length > len ? str.slice(0, len) + '…' : str
}

function StatusBadge({ status }) {
  if (status === 'completed') {
    return <span className="status-badge status-completed">✓ Done</span>
  }
  if (status === 'failed') {
    return <span className="status-badge status-failed">✕ Failed</span>
  }
  return <span className="status-badge status-pending">⟳ Running</span>
}

export default function ExecutionHistory({ history }) {
  const [expanded, setExpanded] = useState(false)

  const toggle = () => setExpanded((v) => !v)

  return (
    <div className={`execution-panel ${expanded ? 'expanded' : 'collapsed'}`}>
      <div
        className="execution-header"
        onClick={toggle}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && toggle()}
        aria-expanded={expanded}
      >
        <div className="execution-header-left">
          <span className="execution-title">Execution History</span>
          <span className="execution-count">{history.length}</span>
        </div>

        <button className="chevron-btn" aria-label={expanded ? 'Collapse' : 'Expand'}>
          <svg
            className={`chevron-icon ${expanded ? 'up' : ''}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="18 15 12 9 6 15" />
          </svg>
        </button>
      </div>

      {expanded && (
        <div className="execution-table-wrapper">
          {history.length === 0 ? (
            <div className="execution-empty">No executions yet. Start a conversation.</div>
          ) : (
            <table className="execution-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Task ID</th>
                  <th>Agents Used</th>
                  <th>Time</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {history.map((entry, idx) => (
                  <tr key={entry.id} style={{ animationDelay: `${idx * 30}ms` }}>
                    <td className="row-number">{history.length - idx}</td>
                    <td>
                      <span className="task-id-cell" title={entry.taskId || 'N/A'}>
                        {truncate(entry.taskId)}
                      </span>
                    </td>
                    <td>
                      <div className="agents-cell">
                        {entry.agentsUsed && entry.agentsUsed.length > 0
                          ? entry.agentsUsed.map((a) => (
                              <span key={a} className="history-agent-badge">{a}</span>
                            ))
                          : <span style={{ color: 'var(--text-muted)' }}>—</span>
                        }
                      </div>
                    </td>
                    <td className="timestamp-cell">{formatTs(entry.timestamp)}</td>
                    <td><StatusBadge status={entry.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  )
}

import { useState, useEffect } from 'react'
import { checkHealth } from '../../api/client'
import './Header.css'

function pad(n) {
  return String(n).padStart(2, '0')
}
function formatTime(d) {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}
function formatDate(d) {
  return d.toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
  })
}

/* ── Moon icon (dark mode indicator) ── */
function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
         strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  )
}

/* ── Sun icon (light mode indicator) ── */
function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
         strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="5" />
      <line x1="12" y1="1"  x2="12" y2="3"  />
      <line x1="12" y1="21" x2="12" y2="23" />
      <line x1="4.22" y1="4.22"   x2="5.64" y2="5.64"  />
      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
      <line x1="1"  y1="12" x2="3"  y2="12" />
      <line x1="21" y1="12" x2="23" y2="12" />
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"  />
      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"  />
    </svg>
  )
}

export default function Header({ theme, onToggleTheme }) {
  const [now, setNow] = useState(new Date())
  const [status, setStatus] = useState('checking')

  /* Live clock */
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  /* Health polling */
  useEffect(() => {
    let alive = true
    async function poll() {
      try {
        await checkHealth()
        if (alive) setStatus('connected')
      } catch {
        if (alive) setStatus('disconnected')
      }
    }
    poll()
    const t = setInterval(poll, 30000)
    return () => { alive = false; clearInterval(t) }
  }, [])

  const statusLabel =
    status === 'checking'     ? 'Checking…'    :
    status === 'connected'    ? 'Connected'    :
    'Disconnected'

  const isLight = theme === 'light'

  return (
    <header className="header">
      {/* ── Left: brand ── */}
      <div className="header-left">
        <div className="header-logo">
          <svg viewBox="0 0 24 24" fill="none" stroke="white"
               strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2L2 7l10 5 10-5-10-5z"/>
            <path d="M2 17l10 5 10-5"/>
            <path d="M2 12l10 5 10-5"/>
          </svg>
        </div>
        <div className="header-brand">
          <span className="header-title">Orchestrix</span>
          <span className="header-subtitle">Multi-Agent System</span>
        </div>
      </div>

      {/* ── Right: clock + theme toggle + status ── */}
      <div className="header-right">
        {/* Clock */}
        <div className="header-datetime">
          <span className="header-time">{formatTime(now)}</span>
          <span className="header-date">{formatDate(now)}</span>
        </div>

        {/* Theme toggle */}
        <button
          className={`theme-toggle ${isLight ? 'light' : 'dark'}`}
          onClick={onToggleTheme}
          aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
          title={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
        >
          <span className="theme-toggle-track">
            <span className="theme-toggle-thumb">
              <span className="theme-icon">
                {isLight ? <SunIcon /> : <MoonIcon />}
              </span>
            </span>
          </span>
          <span className="theme-toggle-label">
            {isLight ? 'Light' : 'Dark'}
          </span>
        </button>

        {/* Status pill */}
        <div className={`header-status ${status}`}>
          <span className={`status-dot ${status}`} />
          {statusLabel}
        </div>
      </div>
    </header>
  )
}

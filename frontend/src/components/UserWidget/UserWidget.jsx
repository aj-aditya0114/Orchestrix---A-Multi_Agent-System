import { useState, useRef, useEffect, useCallback } from 'react'
import { GoogleLogin } from '@react-oauth/google'
import './UserWidget.css'

/* ── Dropdown ── */
function AccountDropdown({ user, onLogout, onClose }) {
  const ref = useRef(null)

  useEffect(() => {
    function handler(e) {
      if (ref.current && !ref.current.contains(e.target)) onClose()
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [onClose])

  return (
    <div className="uw-dropdown" ref={ref} role="menu">
      {/* Profile header */}
      <div className="uw-dropdown-profile">
        <div className="uw-avatar uw-avatar--lg">
          {user.picture
            ? <img src={user.picture} alt="" className="uw-avatar-img" />
            : null
          }
          <span className="uw-avatar-initials">{user.initials}</span>
        </div>
        <div className="uw-dropdown-info">
          {user.name && <span className="uw-dropdown-name">{user.name}</span>}
          <span className="uw-dropdown-email">{user.email}</span>
        </div>
      </div>

      <div className="uw-dropdown-divider" />

      <button
        className="uw-dropdown-item uw-dropdown-signout"
        onClick={onLogout}
        role="menuitem"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
             strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <polyline points="16 17 21 12 16 7" />
          <line x1="21" y1="12" x2="9" y2="12" />
        </svg>
        Sign out
      </button>
    </div>
  )
}

/* ══════════════════════════════════════
   Main widget — rendered at sidebar bottom
══════════════════════════════════════ */
export default function UserWidget({ user, onCredentialResponse, onLogout }) {
  const [open, setOpen] = useState(false)
  const toggle = useCallback(() => setOpen(v => !v), [])
  const close  = useCallback(() => setOpen(false), [])

  /* ── Logged out ── */
  if (!user) {
    return (
      <div className="uw-root uw-root--out">
        <div className="uw-signin-row">
          <div className="uw-signin-left">
            <div className="uw-avatar uw-avatar--ghost">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
                   strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            </div>
            <div className="uw-signin-text">
              <span className="uw-signin-title">Sign in</span>
              <span className="uw-signin-sub">Save your history</span>
            </div>
          </div>

          {/* Google button */}
          <div className="uw-google-wrap">
            <GoogleLogin
              onSuccess={onCredentialResponse}
              onError={() => console.warn('Google login failed')}
              theme="filled_black"
              shape="circle"
              size="medium"
              type="icon"
              useOneTap
            />
          </div>
        </div>
      </div>
    )
  }

  /* ── Logged in ── */
  return (
    <div className="uw-root uw-root--in">
      <button
        className="uw-user-row"
        onClick={toggle}
        aria-label="Account options"
        aria-expanded={open}
      >
        {/* Avatar */}
        <div className="uw-avatar uw-avatar--sm">
          {user.picture
            ? <img src={user.picture} alt="" className="uw-avatar-img" />
            : null
          }
          <span className="uw-avatar-initials">{user.initials}</span>
        </div>

        {/* Name + email */}
        <div className="uw-user-info">
          <span className="uw-user-name">{user.name || user.email.split('@')[0]}</span>
          <span className="uw-user-plan">{user.email}</span>
        </div>

        {/* Kebab / ellipsis */}
        <svg className="uw-more-icon" viewBox="0 0 24 24" fill="currentColor">
          <circle cx="5"  cy="12" r="1.5" />
          <circle cx="12" cy="12" r="1.5" />
          <circle cx="19" cy="12" r="1.5" />
        </svg>
      </button>

      {/* Dropdown anchored above */}
      {open && (
        <AccountDropdown
          user={user}
          onLogout={() => { onLogout(); close() }}
          onClose={close}
        />
      )}
    </div>
  )
}

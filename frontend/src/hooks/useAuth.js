import { useState, useCallback } from 'react'

const STORAGE_KEY = 'orchestrix-user'

function parseJwt(token) {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    )
    return JSON.parse(json)
  } catch {
    return null
  }
}

function getInitials(email, name) {
  // Prefer name if available (e.g. "Aditya Prasad" → "AP")
  if (name) {
    const parts = name.trim().split(/\s+/)
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    }
    return parts[0].slice(0, 2).toUpperCase()
  }
  // Fall back to email local part (e.g. "adityaprasad34" → "AP")
  if (email) {
    const local = email.split('@')[0]
    // Strip trailing digits
    const letters = local.replace(/\d+/g, '')
    // Try to split on separators like . _ -
    const parts = letters.split(/[._-]/).filter(Boolean)
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase()
    }
    // Uppercase-boundary split (camelCase / PascalCase)
    const caps = letters.match(/[A-Z]/g)
    if (caps && caps.length >= 2) {
      return (caps[0] + caps[1]).toUpperCase()
    }
    // Last resort: first two letters
    return letters.slice(0, 2).toUpperCase()
  }
  return '??'
}

function loadStoredUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function saveUser(user) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user))
  } catch {}
}

function clearUser() {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {}
}

export function useAuth() {
  const [user, setUser] = useState(loadStoredUser)

  const handleCredentialResponse = useCallback((response) => {
    // response.credential is a JWT ID token from Google
    const payload = parseJwt(response.credential)
    if (!payload) return

    const userData = {
      email: payload.email || '',
      name: payload.name || '',
      picture: payload.picture || '',
      initials: getInitials(payload.email, payload.name),
      sub: payload.sub,
    }
    saveUser(userData)
    setUser(userData)
  }, [])

  const logout = useCallback(() => {
    clearUser()
    setUser(null)
    // Revoke Google session if the library is loaded
    try {
      window.google?.accounts?.id?.disableAutoSelect()
    } catch {}
  }, [])

  return { user, handleCredentialResponse, logout }
}

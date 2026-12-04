import { useState, useCallback } from 'react'

const STORAGE_KEY = 'orchestrix-chat-sessions'
const MAX_SESSIONS = 50

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function save(sessions) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions.slice(0, MAX_SESSIONS)))
  } catch {}
}

function groupByTime(sessions) {
  const now = new Date()
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const startOfYesterday = new Date(startOfToday - 86400000)
  const startOfLast7 = new Date(startOfToday - 6 * 86400000)
  const startOfLast30 = new Date(startOfToday - 29 * 86400000)

  const groups = {
    Today: [],
    Yesterday: [],
    'Last 7 days': [],
    'Last 30 days': [],
    Older: [],
  }

  for (const s of sessions) {
    const d = new Date(s.updatedAt)
    if (d >= startOfToday)        groups['Today'].push(s)
    else if (d >= startOfYesterday) groups['Yesterday'].push(s)
    else if (d >= startOfLast7)   groups['Last 7 days'].push(s)
    else if (d >= startOfLast30)  groups['Last 30 days'].push(s)
    else                          groups['Older'].push(s)
  }

  // Return only non-empty groups in display order
  return Object.entries(groups).filter(([, arr]) => arr.length > 0)
}

export function useChatHistory() {
  const [sessions, setSessions] = useState(load)

  /** Add or update a session entry */
  const upsertSession = useCallback((session) => {
    setSessions((prev) => {
      // Remove existing entry with same id, prepend updated
      const without = prev.filter((s) => s.id !== session.id)
      const next = [{ ...session, updatedAt: new Date().toISOString() }, ...without]
      save(next)
      return next
    })
  }, [])

  /** Delete a session by id */
  const deleteSession = useCallback((id) => {
    setSessions((prev) => {
      const next = prev.filter((s) => s.id !== id)
      save(next)
      return next
    })
  }, [])

  /** Clear all history */
  const clearAll = useCallback(() => {
    setSessions([])
    try { localStorage.removeItem(STORAGE_KEY) } catch {}
  }, [])

  const grouped = groupByTime(sessions)

  return { sessions, grouped, upsertSession, deleteSession, clearAll }
}

import { useState, useEffect, useCallback } from 'react'
import { fetchAgents } from '../api/client'

export function useAgents() {
  const [agents, setAgents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selectedAgent, setSelectedAgent] = useState(null)

  const loadAgents = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await fetchAgents()
      setAgents(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.message || 'Failed to load agents')
      setAgents([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadAgents()
  }, [loadAgents])

  const handleSelectAgent = useCallback((agent) => {
    setSelectedAgent((prev) =>
      prev?.agent_id === agent.agent_id ? null : agent
    )
  }, [])

  return {
    agents,
    loading,
    error,
    selectedAgent,
    setSelectedAgent: handleSelectAgent,
    refresh: loadAgents,
  }
}

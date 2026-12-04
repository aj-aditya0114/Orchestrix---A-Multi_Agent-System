import axios from 'axios'

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 60000,
})

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.detail ||
      error.response?.data?.message ||
      error.message ||
      'An unexpected error occurred'
    return Promise.reject(new Error(message))
  }
)

export const fetchAgents = async () => {
  const response = await apiClient.get('/api/agents/')
  return response.data
}

export const fetchAgent = async (agentId) => {
  const response = await apiClient.get(`/api/agents/${agentId}`)
  return response.data
}

export const checkAgentAvailability = async (agentId) => {
  const response = await apiClient.get(`/api/agents/${agentId}/availability`)
  return response.data
}

export const sendChatMessage = async (message, taskId = '') => {
  const response = await apiClient.post('/api/chat/', {
    message,
    task_id: taskId,
  })
  return response.data
}

export const executeAgent = async (agentId, payload) => {
  const response = await apiClient.post('/api/executions/', {
    agent_id: agentId,
    ...payload,
  })
  return response.data
}

export const checkHealth = async () => {
  const response = await apiClient.get('/health')
  return response.data
}

export default apiClient

import { useState, useCallback, useRef } from 'react'
import { sendChatMessage } from '../api/client'

let _msgId = 0
let _histId = 0
const uid = (p) => `${p}_${Date.now()}_${++_msgId}`

function newSessionId() {
  return `sess_${Date.now()}_${++_histId}`
}

export function useChat({ onSessionUpdate } = {}) {
  const [sessionId, setSessionId]       = useState(() => newSessionId())
  const [messages,  setMessages]        = useState([])
  const [isLoading, setIsLoading]       = useState(false)
  const [executionHistory, setExecHist] = useState([])

  // Keep a ref so callbacks always see latest messages
  const msgsRef = useRef(messages)
  msgsRef.current = messages

  /** Start a brand-new chat session */
  const newChat = useCallback(() => {
    setSessionId(newSessionId())
    setMessages([])
    setExecHist([])
  }, [])

  /** Load an existing session's messages */
  const loadSession = useCallback((sess) => {
    setSessionId(sess.id)
    setMessages(sess.messages || [])
    setExecHist([])
  }, [])

  const sendMessage = useCallback(async (text) => {
    if (!text.trim() || isLoading) return

    const userMsg = {
      id:        uid('msg'),
      role:      'user',
      content:   text.trim(),
      timestamp: new Date().toISOString(),
    }

    const nextMessages = [...msgsRef.current, userMsg]
    setMessages(nextMessages)
    setIsLoading(true)

    const histEntry = {
      id:         uid('h'),
      taskId:     null,
      agentsUsed: [],
      timestamp:  new Date().toISOString(),
      status:     'pending',
    }
    setExecHist((p) => [histEntry, ...p])

    try {
      const res = await sendChatMessage(text.trim())

      const assistantMsg = {
        id:         uid('msg'),
        role:       'assistant',
        content:    res.response || res.message || 'No response received.',
        agentsUsed: res.agents_used || [],
        taskId:     res.task_id || null,
        timestamp:  new Date().toISOString(),
      }

      const finalMessages = [...nextMessages, assistantMsg]
      setMessages(finalMessages)

      setExecHist((p) => p.map((e) =>
        e.id === histEntry.id
          ? { ...e, taskId: res.task_id || null, agentsUsed: res.agents_used || [], status: 'completed' }
          : e
      ))

      // Persist session to history
      onSessionUpdate?.({
        id:        sessionId,
        title:     text.trim(),           // first user msg becomes the title
        messages:  finalMessages,
        updatedAt: new Date().toISOString(),
      })
    } catch (err) {
      const errMsg = {
        id:        uid('msg'),
        role:      'assistant',
        content:   err.message || 'Something went wrong. Please try again.',
        timestamp: new Date().toISOString(),
        isError:   true,
      }
      const errMessages = [...nextMessages, errMsg]
      setMessages(errMessages)
      setExecHist((p) => p.map((e) =>
        e.id === histEntry.id ? { ...e, status: 'failed' } : e
      ))

      onSessionUpdate?.({
        id:        sessionId,
        title:     text.trim(),
        messages:  errMessages,
        updatedAt: new Date().toISOString(),
      })
    } finally {
      setIsLoading(false)
    }
  }, [isLoading, sessionId, onSessionUpdate])

  return {
    sessionId,
    messages,
    isLoading,
    executionHistory,
    sendMessage,
    newChat,
    loadSession,
  }
}

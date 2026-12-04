import { useEffect, useRef } from 'react'
import MessageBubble from '../MessageBubble/MessageBubble'
import './ChatArea.css'

const HINTS = [
  '✍️ Write a blog post',
  '🔍 Research a topic',
  '📧 Draft an email',
  '🔎 Review my code',
  '📋 Summarize a document',
]

function EmptyState() {
  return (
    <div className="chat-empty">
      <div className="chat-empty-icon">
        <svg viewBox="0 0 24 24">
          <path d="M12 2L2 7l10 5 10-5-10-5z" />
          <path d="M2 17l10 5 10-5" />
          <path d="M2 12l10 5 10-5" />
        </svg>
      </div>
      <h2 className="chat-empty-title">Start a conversation with Orchestrix</h2>
      <p className="chat-empty-subtitle">
        Ask anything and the multi-agent system routes your request to the best available agent automatically.
      </p>
      <div className="chat-empty-hint">
        {HINTS.map((h) => (
          <span key={h} className="hint-chip">{h}</span>
        ))}
      </div>
    </div>
  )
}

function ThinkingIndicator() {
  return (
    <div className="thinking-wrapper">
      <div className="thinking-bubble">
        <div className="thinking-dots">
          <span /><span /><span />
        </div>
        <span className="thinking-text">Orchestrix is thinking…</span>
      </div>
    </div>
  )
}

export default function ChatArea({ messages, isLoading }) {
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isLoading])

  if (messages.length === 0 && !isLoading) {
    return <div className="chat-area"><EmptyState /></div>
  }

  return (
    <div className="chat-area">
      {messages.map((msg) => (
        <MessageBubble key={msg.id} message={msg} />
      ))}
      {isLoading && <ThinkingIndicator />}
      <div ref={bottomRef} />
    </div>
  )
}

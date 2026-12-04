import { useState, useRef, useEffect, useCallback } from 'react'
import './ChatInput.css'

export default function ChatInput({ onSend, isLoading, selectedAgent }) {
  const [text, setText] = useState('')
  const textareaRef = useRef(null)
  const canSend = text.trim().length > 0 && !isLoading

  /* Auto-grow textarea */
  useEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = Math.min(el.scrollHeight, 140) + 'px'
  }, [text])

  const handleSend = useCallback(() => {
    if (!canSend) return
    onSend(text.trim())
    setText('')
    if (textareaRef.current) textareaRef.current.style.height = 'auto'
  }, [canSend, onSend, text])

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="chat-input-wrapper">
      {isLoading && (
        <div className="progress-bar-container">
          <div className="progress-bar" />
        </div>
      )}

      <div className="chat-input-inner">
        {selectedAgent && (
          <div className="active-agent-chip">
            <span className="agent-chip-dot" />
            {selectedAgent.name || selectedAgent.agent_id}
          </div>
        )}

        <div className="chat-input-row">
          <textarea
            ref={textareaRef}
            className="chat-textarea"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isLoading ? 'Waiting for response…' : 'Message Orchestrix…'}
            disabled={isLoading}
            rows={2}
            aria-label="Chat message input"
          />

          <button
            className="send-button"
            onClick={handleSend}
            disabled={!canSend}
            title="Send (Enter)"
            aria-label="Send message"
          >
            <svg viewBox="0 0 24 24">
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>
        </div>

        <span className="input-hint">Enter to send · Shift+Enter for new line</span>
      </div>
    </div>
  )
}

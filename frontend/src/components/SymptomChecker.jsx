import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import API from '../api/axios'

// ── Markdown-like renderer for AI responses ────────────────────────────────
const formatMessage = (text) => {
  const lines = text.split('\n')
  return lines.map((line, i) => {
    if (line.startsWith('**') && line.endsWith('**')) {
      return <div key={i} style={{ fontWeight: 700, marginTop: 6, color: 'var(--accent-cyan)' }}>{line.replace(/\*\*/g, '')}</div>
    }
    if (line.startsWith('- ') || line.startsWith('• ')) {
      return (
        <div key={i} style={{ display: 'flex', gap: 6, marginTop: 4 }}>
          <span style={{ color: 'var(--accent-cyan)', flexShrink: 0 }}>•</span>
          <span>{line.replace(/^[-•]\s/, '').replace(/\*\*(.*?)\*\*/g, '$1')}</span>
        </div>
      )
    }
    if (line.trim() === '') return <div key={i} style={{ height: 6 }} />
    return <div key={i} style={{ marginTop: 2 }}>{line.replace(/\*\*(.*?)\*\*/g, '$1')}</div>
  })
}

// ── Urgency badge ──────────────────────────────────────────────────────────
const UrgencyBadge = ({ level }) => {
  const cfg = {
    urgent: { label: '🚨 Urgent — See a doctor immediately', color: 'var(--accent-red)', bg: 'rgba(239,68,68,0.12)', border: 'rgba(239,68,68,0.3)' },
    moderate: { label: '⚠️ Moderate — Book soon', color: 'var(--accent-amber)', bg: 'rgba(245,158,11,0.12)', border: 'rgba(245,158,11,0.3)' },
    routine: { label: '✅ Routine — Schedule at your convenience', color: 'var(--accent-emerald)', bg: 'rgba(16,185,129,0.12)', border: 'rgba(16,185,129,0.3)' },
  }
  const c = cfg[level] || cfg.routine
  return (
    <div style={{ margin: '8px 0', padding: '6px 12px', borderRadius: 8, background: c.bg, border: `1px solid ${c.border}`, fontSize: 12, fontWeight: 600, color: c.color }}>
      {c.label}
    </div>
  )
}

// ── Doctor suggestion card ─────────────────────────────────────────────────
const DoctorSuggestion = ({ doctor }) => {
  const navigate = useNavigate()
  return (
    <div
      onClick={() => navigate(`/book/${doctor._id}`)}
      style={{
        display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px',
        background: 'rgba(0,212,255,0.06)', border: '1px solid rgba(0,212,255,0.2)',
        borderRadius: 10, cursor: 'pointer', marginTop: 6, transition: 'all 0.2s',
      }}
      onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(0,212,255,0.12)'}
      onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(0,212,255,0.06)'}
    >
      <div style={{
        width: 36, height: 36, borderRadius: 10, background: 'rgba(0,212,255,0.15)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontWeight: 700, fontSize: 13, color: 'var(--accent-cyan)', flexShrink: 0,
      }}>
        {doctor.name?.split(' ').slice(-1)[0]?.[0]}{doctor.name?.split(' ').slice(-2, -1)[0]?.[0]}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{doctor.name}</div>
        <div style={{ fontSize: 11, color: 'var(--accent-cyan)' }}>{doctor.specialization} · ₹{doctor.consultationFee}</div>
      </div>
      <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Book →</span>
    </div>
  )
}

// ── Typing indicator ───────────────────────────────────────────────────────
const TypingDots = () => (
  <div style={{ display: 'flex', gap: 4, alignItems: 'center', padding: '8px 0' }}>
    {[0, 1, 2].map((i) => (
      <div
        key={i}
        style={{
          width: 7, height: 7, borderRadius: '50%', background: 'var(--accent-cyan)',
          animation: `typingDot 1.2s ease-in-out ${i * 0.2}s infinite`,
        }}
      />
    ))}
    <style>{`
      @keyframes typingDot {
        0%, 80%, 100% { opacity: 0.3; transform: scale(0.8); }
        40% { opacity: 1; transform: scale(1); }
      }
    `}</style>
  </div>
)

// ── Main SymptomChecker Component ─────────────────────────────────────────
const SymptomChecker = () => {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "Hi! I'm **MedBot** 🩺\n\nDescribe your symptoms and I'll recommend which specialist you should see. I use medical triage guidelines to guide you.\n\nWhat's bothering you today?",
      metadata: null,
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [aiEnabled, setAiEnabled] = useState(true)
  const messagesEndRef = useRef(null)
  const inputRef = useRef(null)

  // Check if AI is enabled on mount
  useEffect(() => {
    API.get('/ai/status')
      .then(({ data }) => setAiEnabled(data.aiEnabled))
      .catch(() => setAiEnabled(false))
  }, [])

  // Auto scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Focus input when opened
  useEffect(() => {
    if (isOpen) setTimeout(() => inputRef.current?.focus(), 100)
  }, [isOpen])

  const sendMessage = async () => {
    const text = input.trim()
    if (!text || loading) return

    const userMsg = { role: 'user', content: text, metadata: null }
    const newMessages = [...messages, userMsg]
    setMessages(newMessages)
    setInput('')
    setLoading(true)

    try {
      // Build conversation history (exclude the initial greeting)
      const history = newMessages.slice(1).map((m) => ({ role: m.role, content: m.content }))

      const { data } = await API.post('/ai/symptom-check', {
        symptoms: text,
        conversationHistory: history.slice(0, -1), // history without the latest user message
      })

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: data.response,
          metadata: data.metadata,
        },
      ])
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: err.response?.data?.message === 'GEMINI_API_KEY is not set in environment variables'
            ? '⚙️ The AI key is not configured yet. Please add your Gemini API key to the backend `.env` file.'
            : '❌ Something went wrong. Please try again.',
          metadata: null,
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const clearChat = () => {
    setMessages([{
      role: 'assistant',
      content: "Hi! I'm **MedBot** 🩺\n\nDescribe your symptoms and I'll recommend which specialist you should see.\n\nWhat's bothering you today?",
      metadata: null,
    }])
  }

  const quickPrompts = [
    'I have chest pain and shortness of breath',
    'Severe headache and blurry vision',
    'Knee pain after a fall',
    'I have high fever for 3 days',
  ]

  return (
    <>
      {/* ── Floating Toggle Button ── */}
      <button
        onClick={() => setIsOpen((o) => !o)}
        id="symptom-checker-toggle"
        title="AI Symptom Checker"
        style={{
          position: 'fixed', bottom: 28, right: 28, zIndex: 1000,
          width: 60, height: 60, borderRadius: '50%',
          background: 'linear-gradient(135deg, var(--accent-cyan), #7c3aed)',
          border: 'none', cursor: 'pointer', boxShadow: '0 8px 32px rgba(0,212,255,0.4)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26,
          transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
          transform: isOpen ? 'rotate(180deg) scale(0.9)' : 'scale(1)',
        }}
      >
        {isOpen ? '✕' : '🩺'}
      </button>

      {/* Pulse ring on closed state */}
      {!isOpen && (
        <div style={{
          position: 'fixed', bottom: 28, right: 28, zIndex: 999,
          width: 60, height: 60, borderRadius: '50%',
          border: '2px solid rgba(0,212,255,0.4)',
          animation: 'pulseRing 2s ease-out infinite',
          pointerEvents: 'none',
        }}>
          <style>{`
            @keyframes pulseRing {
              0% { transform: scale(1); opacity: 1; }
              100% { transform: scale(1.8); opacity: 0; }
            }
          `}</style>
        </div>
      )}

      {/* ── Chat Panel ── */}
      <div style={{
        position: 'fixed', bottom: 100, right: 28, zIndex: 1000,
        width: 380, maxHeight: 560,
        background: 'var(--bg-card)',
        border: '1px solid rgba(0,212,255,0.25)',
        borderRadius: 20,
        boxShadow: '0 24px 80px rgba(0,0,0,0.5), 0 0 0 1px rgba(0,212,255,0.1)',
        display: 'flex', flexDirection: 'column',
        overflow: 'hidden',
        opacity: isOpen ? 1 : 0,
        transform: isOpen ? 'translateY(0) scale(1)' : 'translateY(20px) scale(0.95)',
        pointerEvents: isOpen ? 'auto' : 'none',
        transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
      }}>
        {/* Header */}
        <div style={{
          background: 'linear-gradient(135deg, rgba(0,212,255,0.15), rgba(124,58,237,0.15))',
          borderBottom: '1px solid rgba(0,212,255,0.2)',
          padding: '14px 16px',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 38, height: 38, borderRadius: 12,
              background: 'linear-gradient(135deg, var(--accent-cyan), #7c3aed)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18,
            }}>🩺</div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-primary)' }}>MedBot AI</div>
              <div style={{ fontSize: 11, color: 'var(--accent-emerald)', display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'currentColor', display: 'inline-block' }} />
                {aiEnabled ? 'Online' : 'Offline'}
              </div>
            </div>
          </div>
          <button
            onClick={clearChat}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: 11, padding: '4px 8px', borderRadius: 6, transition: 'all 0.2s' }}
            title="Clear conversation"
          >
            Clear
          </button>
        </div>

        {/* Messages */}
        <div style={{
          flex: 1, overflowY: 'auto', padding: '12px 14px',
          display: 'flex', flexDirection: 'column', gap: 12,
          scrollbarWidth: 'thin',
        }}>
          {messages.map((msg, i) => (
            <div key={i} style={{
              display: 'flex',
              flexDirection: msg.role === 'user' ? 'row-reverse' : 'row',
              gap: 8, alignItems: 'flex-start',
            }}>
              {/* Avatar */}
              <div style={{
                width: 30, height: 30, borderRadius: '50%', flexShrink: 0,
                background: msg.role === 'user' ? 'var(--accent-purple)' : 'linear-gradient(135deg, var(--accent-cyan), #7c3aed)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14,
              }}>
                {msg.role === 'user' ? '👤' : '🩺'}
              </div>

              {/* Bubble */}
              <div style={{
                maxWidth: '80%',
                background: msg.role === 'user'
                  ? 'linear-gradient(135deg, var(--accent-purple), #7c3aed)'
                  : 'var(--bg-secondary)',
                border: msg.role === 'user' ? 'none' : '1px solid var(--border)',
                borderRadius: msg.role === 'user' ? '16px 4px 16px 16px' : '4px 16px 16px 16px',
                padding: '10px 13px',
                fontSize: 13, lineHeight: 1.55, color: 'var(--text-primary)',
              }}>
                {formatMessage(msg.content)}

                {/* Metadata — urgency + doctors */}
                {msg.metadata && (
                  <div style={{ marginTop: 8 }}>
                    <UrgencyBadge level={msg.metadata.urgencyLevel} />
                    {msg.metadata.availableDoctors?.length > 0 && (
                      <div style={{ marginTop: 8 }}>
                        <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>
                          Available on MedQueue
                        </div>
                        {msg.metadata.availableDoctors.map((d) => (
                          <DoctorSuggestion key={d._id} doctor={d} />
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}

          {/* Typing indicator */}
          {loading && (
            <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
              <div style={{ width: 30, height: 30, borderRadius: '50%', background: 'linear-gradient(135deg, var(--accent-cyan), #7c3aed)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>🩺</div>
              <div style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: '4px 16px 16px 16px', padding: '10px 14px' }}>
                <TypingDots />
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick prompts — shown only at start as subtle suggestions */}
        {messages.length === 1 && (
          <div style={{ padding: '0 14px 8px' }}>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', marginBottom: 5, textTransform: 'uppercase', letterSpacing: 0.8 }}>💡 Or try an example:</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
              {quickPrompts.map((p) => (
                <button
                  key={p}
                  onClick={() => { setInput(p); setTimeout(() => inputRef.current?.focus(), 0) }}
                  style={{
                    fontSize: 11, padding: '4px 9px', borderRadius: 99,
                    background: 'transparent',
                    border: '1px solid rgba(255,255,255,0.1)',
                    color: 'var(--text-muted)', cursor: 'pointer', transition: 'all 0.2s',
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'rgba(0,212,255,0.3)'; e.currentTarget.style.color = 'var(--accent-cyan)' }}
                  onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'; e.currentTarget.style.color = 'var(--text-muted)' }}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input area */}
        <div style={{
          padding: '10px 12px', borderTop: '1px solid var(--border)',
          display: 'flex', gap: 8, alignItems: 'flex-end',
          background: 'var(--bg-secondary)',
        }}>
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Describe your symptoms…"
            rows={1}
            style={{
              flex: 1, resize: 'none', background: 'var(--bg-card)',
              border: '1px solid var(--border)', borderRadius: 12,
              padding: '9px 12px', color: 'var(--text-primary)', fontSize: 13,
              outline: 'none', fontFamily: 'inherit', lineHeight: 1.4,
              maxHeight: 80, overflowY: 'auto',
              transition: 'border-color 0.2s',
            }}
            onFocus={(e) => e.target.style.borderColor = 'rgba(0,212,255,0.5)'}
            onBlur={(e) => e.target.style.borderColor = 'var(--border)'}
          />
          <button
            onClick={sendMessage}
            disabled={!input.trim() || loading}
            style={{
              width: 38, height: 38, borderRadius: 12, flexShrink: 0,
              background: input.trim() && !loading
                ? 'linear-gradient(135deg, var(--accent-cyan), #7c3aed)'
                : 'var(--bg-card)',
              border: '1px solid var(--border)',
              cursor: input.trim() && !loading ? 'pointer' : 'not-allowed',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 17, transition: 'all 0.2s',
            }}
          >
            {loading ? <span style={{ fontSize: 12 }}>⏳</span> : '➤'}
          </button>
        </div>

        {/* Disclaimer */}
        <div style={{ padding: '5px 14px 8px', fontSize: 10, color: 'var(--text-muted)', textAlign: 'center', lineHeight: 1.4 }}>
          ⚠️ Not a substitute for professional medical advice. For emergencies, call 112.
        </div>
      </div>
    </>
  )
}

export default SymptomChecker

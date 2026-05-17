import { useState, useEffect, useRef } from 'react'
import { useParams, Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { io as socketIO } from 'socket.io-client'
import API from '../api/axios'
import { useAuth } from '../context/AuthContext'

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000'

const statusConfig = {
  'confirmed':   { label: 'Confirmed',   color: 'var(--accent-cyan)',    icon: '✅' },
  'in-queue':    { label: 'In Queue',    color: 'var(--accent-purple)',  icon: '🔢' },
  'in-progress': { label: "Doctor's Now", color: 'var(--accent-emerald)', icon: '🔄' },
  'completed':   { label: 'Completed',   color: 'var(--accent-blue)',    icon: '✔️' },
  'cancelled':   { label: 'Cancelled',   color: 'var(--accent-red)',     icon: '✖️' },
}

const QueueStatus = () => {
  const { appointmentId } = useParams()
  const { user } = useAuth()

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [yourTurn, setYourTurn] = useState(false)
  const intervalRef = useRef(null)

  const fetchPosition = async () => {
    try {
      const res = await API.get(`/queue/position/${appointmentId}`)
      setData(res.data)
      if (res.data.status === 'in-progress') setYourTurn(true)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to fetch queue position')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchPosition()
    // Auto-refresh every 30 seconds
    intervalRef.current = setInterval(fetchPosition, 30000)
    return () => clearInterval(intervalRef.current)
  }, [appointmentId])

  // Socket.IO for real-time "your turn" notification
  useEffect(() => {
    if (!user) return
    const socket = socketIO(SOCKET_URL, { transports: ['websocket'] })
    socket.emit('join-patient-room', user._id)

    socket.on('your-turn', (payload) => {
      setYourTurn(true)
      toast.success("🎉 It's your turn! Please go to the doctor's cabin.", { duration: 10000 })
      fetchPosition()
    })

    socket.on('appointment-update', (updatedAppointment) => {
      if (updatedAppointment._id === appointmentId) {
        fetchPosition()
      }
    })

    return () => socket.disconnect()
  }, [user, appointmentId])

  if (loading) {
    return (
      <div className="page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="spinner spinner-lg" />
      </div>
    )
  }

  if (!data) {
    return (
      <div className="page">
        <div className="container">
          <div className="empty-state">
            <div className="empty-state-icon">❌</div>
            <div className="empty-state-title">Appointment not found</div>
            <Link to="/my-appointments" className="btn btn-primary" style={{ marginTop: 20 }}>
              Back to My Appointments
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const cfg = statusConfig[data.status] || statusConfig['confirmed']
  const isCompleted = data.status === 'completed'
  const isCancelled = data.status === 'cancelled'

  return (
    <div className="page">
      <div className="container" style={{ maxWidth: 600, padding: '40px 24px' }}>

        {/* Your Turn Banner */}
        {yourTurn && !isCompleted && (
          <div style={{
            background: 'rgba(16,185,129,0.12)',
            border: '1px solid rgba(16,185,129,0.4)',
            borderRadius: 'var(--radius-lg)', padding: '20px 24px',
            marginBottom: 24, textAlign: 'center', animation: 'fadeIn 0.4s ease',
          }} className="fade-in">
            <div style={{ fontSize: 32, marginBottom: 8 }}>🎉</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--accent-emerald)' }}>
              It's your turn!
            </div>
            <p style={{ color: 'var(--text-secondary)', marginTop: 4 }}>
              Please proceed to the doctor's cabin now.
            </p>
          </div>
        )}

        {/* Header */}
        <div className="page-header" style={{ paddingTop: 0, paddingBottom: 24 }}>
          <p className="section-tag">Live Tracking</p>
          <h1 className="page-title">Queue Status</h1>
          <p className="page-subtitle">Real-time position updates · Auto-refreshes every 30s</p>
        </div>

        {/* Token card */}
        <div className="card" style={{ textAlign: 'center', padding: '32px 24px', marginBottom: 20 }}>
          <p style={{ fontSize: 12, fontWeight: 700, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 8 }}>
            Your Queue Token
          </p>
          <div style={{
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: 64, fontWeight: 800,
            color: isCompleted ? 'var(--accent-emerald)' : isCancelled ? 'var(--accent-red)' : 'var(--accent-cyan)',
            lineHeight: 1, marginBottom: 8,
            filter: isCompleted ? 'none' : 'drop-shadow(0 0 20px rgba(0,212,255,0.4))',
          }}>
            {String(data.queueNumber).padStart(3, '0')}
          </div>
          <span style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            padding: '6px 16px', borderRadius: 99,
            background: `${cfg.color}18`, color: cfg.color,
            fontSize: 13, fontWeight: 600, border: `1px solid ${cfg.color}30`,
          }}>
            {cfg.icon} {cfg.label}
          </span>
        </div>

        {/* Wait info */}
        {!isCompleted && !isCancelled && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
            <div className="card" style={{ textAlign: 'center', padding: '20px 16px' }}>
              <div style={{ fontSize: 36, fontWeight: 800, color: 'var(--accent-amber)', lineHeight: 1 }}>
                {data.patientsAhead}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                Patients Ahead
              </div>
            </div>
            <div className="card" style={{ textAlign: 'center', padding: '20px 16px' }}>
              <div style={{ fontSize: 36, fontWeight: 800, color: 'var(--accent-blue)', lineHeight: 1 }}>
                {data.estimatedWaitTime}
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                Est. Wait (mins)
              </div>
            </div>
          </div>
        )}

        {/* Appointment details */}
        <div className="card" style={{ marginBottom: 20 }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Appointment Details</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[
              { label: '👨‍⚕️ Doctor', value: `Dr. ${data.doctor?.user?.name || data.doctor?.name || '—'}` },
              { label: '🏥 Specialization', value: data.doctor?.specialization || '—' },
              { label: '📅 Date', value: data.appointmentDate ? new Date(data.appointmentDate).toDateString() : '—' },
              { label: '🕐 Time', value: data.timeSlot ? `${data.timeSlot.start} – ${data.timeSlot.end}` : '—' },
            ].map(({ label, value }) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 12px', background: 'var(--bg-secondary)', borderRadius: 8, border: '1px solid var(--border)' }}>
                <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{label}</span>
                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Progress bar */}
        {!isCompleted && !isCancelled && (
          <div className="card" style={{ marginBottom: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Queue Progress</span>
              <span style={{ fontSize: 13, fontWeight: 600 }}>
                {data.patientsAhead === 0 ? 'Almost there!' : `${data.patientsAhead} ahead`}
              </span>
            </div>
            <div style={{ height: 8, background: 'var(--bg-secondary)', borderRadius: 99, overflow: 'hidden', border: '1px solid var(--border)' }}>
              <div style={{
                height: '100%',
                width: `${Math.max(5, 100 - (data.patientsAhead * 20))}%`,
                background: 'linear-gradient(90deg, var(--accent-cyan), var(--accent-blue))',
                borderRadius: 99,
                transition: 'width 0.8s ease',
              }} />
            </div>
          </div>
        )}

        {isCompleted && (
          <div className="alert alert-success" style={{ marginBottom: 24, justifyContent: 'center', textAlign: 'center' }}>
            ✅ Your appointment is complete. We hope you feel better soon!
          </div>
        )}

        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={fetchPosition} className="btn btn-secondary" style={{ flex: 1 }}>
            🔄 Refresh Now
          </button>
          <Link to="/my-appointments" className="btn btn-ghost" style={{ flex: 1, textAlign: 'center' }}>
            ← Back
          </Link>
        </div>
      </div>
    </div>
  )
}

export default QueueStatus

import { format } from 'date-fns'
import { Link } from 'react-router-dom'

const statusConfig = {
  'confirmed':   { label: 'Waiting',     color: 'var(--accent-amber)',   bg: 'rgba(245,158,11,0.1)' },
  'in-queue':    { label: 'In Queue',    color: 'var(--accent-purple)',  bg: 'rgba(139,92,246,0.1)' },
  'in-progress': { label: 'In Progress', color: 'var(--accent-cyan)',    bg: 'rgba(0,212,255,0.1)' },
  'completed':   { label: 'Done',        color: 'var(--accent-emerald)', bg: 'rgba(16,185,129,0.1)' },
  'cancelled':   { label: 'Cancelled',   color: 'var(--accent-red)',     bg: 'rgba(239,68,68,0.1)' },
}

/**
 * QueueCard — used by DoctorDashboard to display each patient in today's queue
 * Props:
 *  - entry: appointment object (with populated patient)
 *  - position: number (queue position)
 *  - isCurrent: boolean (is currently being seen)
 *  - onStatusChange: (id, newStatus) => void
 */
const QueueCard = ({ entry, position, isCurrent, onStatusChange }) => {
  const cfg = statusConfig[entry.status] || statusConfig['confirmed']
  const initials = entry.patient?.name
    ?.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) || '?'

  return (
    <div
      className="card fade-in"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 16,
        padding: '16px 20px',
        border: isCurrent
          ? '1px solid var(--accent-cyan)'
          : '1px solid var(--border)',
        background: isCurrent ? 'rgba(0,212,255,0.04)' : 'var(--bg-card)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {isCurrent && (
        <div style={{
          position: 'absolute', left: 0, top: 0, bottom: 0,
          width: 4, background: 'var(--accent-cyan)',
          borderRadius: '4px 0 0 4px',
        }} />
      )}

      {/* Queue number */}
      <div style={{
        width: 44, height: 44, borderRadius: 10,
        background: isCurrent ? 'rgba(0,212,255,0.15)' : 'var(--bg-secondary)',
        border: `1px solid ${isCurrent ? 'rgba(0,212,255,0.3)' : 'var(--border)'}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: 'JetBrains Mono, monospace',
        fontWeight: 700, fontSize: 16,
        color: isCurrent ? 'var(--accent-cyan)' : 'var(--text-secondary)',
        flexShrink: 0,
      }}>
        {String(entry.queueNumber).padStart(2, '0')}
      </div>

      {/* Avatar */}
      <div className="avatar avatar-sm" style={{ flexShrink: 0 }}>{initials}</div>

      {/* Patient info */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)', marginBottom: 2 }}>
          {entry.patient?.name || 'Unknown'}
          {isCurrent && (
            <span style={{
              marginLeft: 8, fontSize: 11, padding: '2px 8px',
              borderRadius: 99, background: 'rgba(0,212,255,0.15)',
              color: 'var(--accent-cyan)', fontWeight: 600,
            }}>
              Current
            </span>
          )}
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
          🕐 {entry.timeSlot?.start} – {entry.timeSlot?.end}
          {entry.symptoms && (
            <span style={{ marginLeft: 8 }}>· {entry.symptoms.slice(0, 40)}{entry.symptoms.length > 40 ? '…' : ''}</span>
          )}
        </div>
      </div>

      {/* Status badge */}
      <div style={{
        padding: '4px 12px', borderRadius: 99,
        background: cfg.bg, color: cfg.color,
        fontSize: 12, fontWeight: 600, flexShrink: 0,
      }}>
        {cfg.label}
      </div>

      {/* Actions */}
      {onStatusChange && !['completed', 'cancelled'].includes(entry.status) && (
        <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
          {entry.status !== 'in-progress' && (
            <button
              onClick={() => onStatusChange(entry._id, 'in-progress')}
              className="btn btn-primary btn-sm"
              style={{ fontSize: 12, padding: '6px 12px' }}
            >
              See Now
            </button>
          )}
          {entry.status === 'in-progress' && (
            <>
              {entry.type === 'telemedicine' && (
                <Link
                  to={`/call/${entry._id}`}
                  className="btn btn-primary btn-sm"
                  style={{ fontSize: 12, padding: '6px 12px', background: 'var(--accent-blue)', color: '#fff', border: 'none' }}
                >
                  📹 Join Call
                </Link>
              )}
              <button
                onClick={() => onStatusChange(entry._id, 'completed')}
                className="btn btn-sm"
                style={{ fontSize: 12, padding: '6px 12px', background: 'rgba(16,185,129,0.15)', color: 'var(--accent-emerald)', border: '1px solid rgba(16,185,129,0.3)' }}
              >
                ✓ Done
              </button>
            </>
          )}
          <button
            onClick={() => onStatusChange(entry._id, 'no-show')}
            className="btn btn-sm"
            style={{ fontSize: 12, padding: '6px 12px', background: 'rgba(239,68,68,0.1)', color: 'var(--accent-red)', border: '1px solid rgba(239,68,68,0.2)' }}
          >
            No-Show
          </button>
        </div>
      )}
    </div>
  )
}

export default QueueCard

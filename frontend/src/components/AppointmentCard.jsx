import { Link } from 'react-router-dom'
import { format } from 'date-fns'

const statusConfig = {
  pending:     { label: 'Pending',     badge: 'badge-amber',  icon: '⏳' },
  confirmed:   { label: 'Confirmed',   badge: 'badge-cyan',   icon: '✅' },
  'in-queue':  { label: 'In Queue',    badge: 'badge-purple', icon: '🔢' },
  'in-progress': { label: 'In Progress', badge: 'badge-green', icon: '🔄' },
  completed:   { label: 'Completed',   badge: 'badge-green',  icon: '✔️' },
  cancelled:   { label: 'Cancelled',   badge: 'badge-red',    icon: '✖️' },
  'no-show':   { label: 'No Show',     badge: 'badge-red',    icon: '❌' },
}

const AppointmentCard = ({ appointment, onCancel, showDoctor = true }) => {
  const { doctor, patient, appointmentDate, timeSlot, status, queueNumber, symptoms, amount } = appointment
  const cfg = statusConfig[status] || statusConfig.pending

  const personName = showDoctor ? `Dr. ${doctor?.user?.name}` : patient?.name
  const personSub = showDoctor ? doctor?.specialization : `${patient?.gender || ''} · ${patient?.bloodGroup || ''}`

  const initials = (showDoctor ? doctor?.user?.name : patient?.name)
    ?.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)

  return (
    <div className="card fade-in" style={styles.card}>
      {/* Top row */}
      <div style={styles.topRow}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div className="avatar">{initials}</div>
          <div>
            <div style={styles.personName}>{personName}</div>
            <div style={styles.personSub}>{personSub}</div>
          </div>
        </div>
        <span className={`badge ${cfg.badge}`}>
          {cfg.icon} {cfg.label}
        </span>
      </div>

      {/* Info grid */}
      <div style={styles.infoGrid}>
        <div style={styles.infoItem}>
          <span style={styles.infoLabel}>📅 Date</span>
          <span style={styles.infoValue}>
            {format(new Date(appointmentDate), 'EEE, MMM d, yyyy')}
          </span>
        </div>
        <div style={styles.infoItem}>
          <span style={styles.infoLabel}>🕐 Time</span>
          <span style={styles.infoValue}>{timeSlot?.start} – {timeSlot?.end}</span>
        </div>
        {queueNumber && (
          <div style={styles.infoItem}>
            <span style={styles.infoLabel}>🎫 Token</span>
            <span style={{ ...styles.infoValue, fontFamily: 'JetBrains Mono', color: 'var(--accent-cyan)', fontWeight: 700 }}>
              {queueNumber}
            </span>
          </div>
        )}
        <div style={styles.infoItem}>
          <span style={styles.infoLabel}>💰 Fee</span>
          <span style={styles.infoValue}>₹{amount}</span>
        </div>
      </div>

      {symptoms && (
        <div style={styles.symptoms}>
          <span style={styles.infoLabel}>Symptoms:</span>
          <p style={styles.symptomsText}>{symptoms}</p>
        </div>
      )}

      {/* Actions */}
      <div style={styles.actions}>
        {status === 'in-progress' && appointment.type === 'telemedicine' && (
          <Link to={`/call/${appointment._id}`} className="btn btn-primary btn-sm" style={{ background: 'var(--accent-blue)', color: '#fff', border: 'none' }}>
            📹 Join Video Call
          </Link>
        )}
        {queueNumber && ['confirmed', 'in-queue'].includes(status) && (
          <Link to={`/queue-status/${appointment._id}`} className="btn btn-secondary btn-sm">
            📍 Track Queue
          </Link>
        )}
        {!['cancelled', 'completed', 'no-show'].includes(status) && onCancel && (
          <button
            onClick={() => onCancel(appointment._id)}
            className="btn btn-danger btn-sm"
          >
            Cancel
          </button>
        )}
      </div>
    </div>
  )
}

const styles = {
  card: {
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
    padding: 20,
  },
  topRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  personName: {
    fontSize: 15,
    fontWeight: 700,
    color: 'var(--text-primary)',
  },
  personSub: {
    fontSize: 12,
    color: 'var(--accent-cyan)',
    marginTop: 2,
  },
  infoGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: 12,
    background: 'var(--bg-secondary)',
    borderRadius: 'var(--radius-md)',
    padding: 14,
    border: '1px solid var(--border)',
  },
  infoItem: {
    display: 'flex',
    flexDirection: 'column',
    gap: 3,
  },
  infoLabel: {
    fontSize: 11,
    color: 'var(--text-muted)',
    fontWeight: 500,
  },
  infoValue: {
    fontSize: 13,
    fontWeight: 600,
    color: 'var(--text-primary)',
  },
  symptoms: {
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
  },
  symptomsText: {
    fontSize: 13,
    color: 'var(--text-secondary)',
    lineHeight: 1.5,
  },
  actions: {
    display: 'flex',
    gap: 8,
  },
}

export default AppointmentCard
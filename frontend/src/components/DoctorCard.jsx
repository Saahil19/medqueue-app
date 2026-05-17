import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const StarRating = ({ rating }) => {
  return (
    <div className="stars">
      {[1, 2, 3, 4, 5].map((s) => (
        <span key={s} style={{ fontSize: 13 }}>
          {s <= Math.floor(rating) ? '★' : s - rating < 1 ? '½' : '☆'}
        </span>
      ))}
    </div>
  )
}

const DoctorCard = ({ doctor }) => {
  const { user: currentUser } = useAuth()
  const { user, specialization, hospital, experience, consultationFee, rating, totalRatings, availability, currentQueueCount, averageWaitTime } = doctor

  const initials = user?.name
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)

  const todayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date().getDay()]
  const todaySlot = availability?.find((a) => a.day === todayName && a.isAvailable)

  return (
    <div className="card card-hover fade-in" style={styles.card}>
      {/* Header */}
      <div style={styles.header}>
        <div className="avatar avatar-lg" style={{ fontSize: 20 }}>
          {initials}
        </div>
        <div style={styles.headerInfo}>
          <h3 style={styles.name}>Dr. {user?.name}</h3>
          <p style={styles.spec}>{specialization}</p>
          <p style={styles.hospital}>🏥 {hospital}</p>
        </div>
        <div style={styles.ratingBox}>
          <span style={styles.ratingNum}>{rating?.toFixed(1)}</span>
          <StarRating rating={rating || 0} />
          <span style={styles.ratingCount}>{totalRatings} reviews</span>
        </div>
      </div>

      {/* Stats */}
      <div style={styles.stats}>
        <div style={styles.stat}>
          <span style={styles.statValue}>{experience}y</span>
          <span style={styles.statLabel}>Experience</span>
        </div>
        <div style={styles.statDivider} />
        <div style={styles.stat}>
          <span style={styles.statValue}>₹{consultationFee}</span>
          <span style={styles.statLabel}>Consultation</span>
        </div>
        <div style={styles.statDivider} />
        <div style={styles.stat}>
          <span style={styles.statValue}>{averageWaitTime}m</span>
          <span style={styles.statLabel}>Avg. Wait</span>
        </div>
        <div style={styles.statDivider} />
        <div style={styles.stat}>
          <span style={styles.statValue}>{currentQueueCount}</span>
          <span style={styles.statLabel}>In Queue</span>
        </div>
      </div>

      {/* Availability */}
      <div style={styles.availability}>
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
          {availability?.slice(0, 4).map((slot) => (
            <span key={slot.day} className={`badge ${slot.day === todayName ? 'badge-cyan' : 'badge-green'}`} style={{ fontSize: 11 }}>
              {slot.day === todayName && <span className="pulse-dot" style={{ width: 6, height: 6 }} />}
              {slot.day.slice(0, 3)} {slot.startTime}
            </span>
          ))}
          {availability?.length > 4 && (
            <span className="badge" style={{ fontSize: 11, background: 'rgba(255,255,255,0.05)', color: 'var(--text-muted)' }}>
              +{availability.length - 4} more
            </span>
          )}
        </div>
        {todaySlot ? (
          <span style={{ fontSize: 12, color: 'var(--accent-emerald)', fontWeight: 500 }}>
            ● Available today
          </span>
        ) : (
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Not available today</span>
        )}
      </div>

      {/* Action */}
      {currentUser?.role === 'doctor' ? (
        <button className="btn btn-secondary btn-full" disabled style={{ marginTop: 16, opacity: 0.6, cursor: 'not-allowed' }}>
          Doctors Cannot Book
        </button>
      ) : (
        <Link to={`/book/${doctor._id}`} className="btn btn-primary btn-full" style={{ marginTop: 16 }}>
          Book Appointment →
        </Link>
      )}
    </div>
  )
}

const styles = {
  card: {
    display: 'flex',
    flexDirection: 'column',
    gap: 0,
  },
  header: {
    display: 'flex',
    gap: 14,
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  headerInfo: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: 700,
    color: 'var(--text-primary)',
    marginBottom: 3,
  },
  spec: {
    fontSize: 13,
    color: 'var(--accent-cyan)',
    fontWeight: 600,
    marginBottom: 4,
  },
  hospital: {
    fontSize: 12,
    color: 'var(--text-secondary)',
  },
  ratingBox: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-end',
    gap: 3,
  },
  ratingNum: {
    fontSize: 22,
    fontWeight: 800,
    color: 'var(--accent-amber)',
    lineHeight: 1,
  },
  ratingCount: {
    fontSize: 11,
    color: 'var(--text-muted)',
  },
  stats: {
    display: 'flex',
    justifyContent: 'space-between',
    background: 'var(--bg-secondary)',
    borderRadius: 'var(--radius-md)',
    padding: '14px 16px',
    marginBottom: 16,
    border: '1px solid var(--border)',
  },
  stat: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 2,
    flex: 1,
  },
  statValue: {
    fontSize: 16,
    fontWeight: 700,
    color: 'var(--text-primary)',
  },
  statLabel: {
    fontSize: 11,
    color: 'var(--text-muted)',
  },
  statDivider: {
    width: 1,
    background: 'var(--border)',
    alignSelf: 'stretch',
    margin: '0 8px',
  },
  availability: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
}

export default DoctorCard
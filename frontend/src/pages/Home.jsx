import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const SPECIALIZATIONS = [
  { icon: '❤️', name: 'Cardiology' },
  { icon: '🧠', name: 'Neurology' },
  { icon: '🦴', name: 'Orthopedics' },
  { icon: '🌿', name: 'Dermatology' },
  { icon: '👶', name: 'Pediatrics' },
  { icon: '🩺', name: 'General Medicine' },
  { icon: '👁️', name: 'Ophthalmology' },
  { icon: '🦷', name: 'Dentistry' },
]

const STATS = [
  { value: '200+', label: 'Verified Doctors' },
  { value: '50K+', label: 'Appointments Booked' },
  { value: '15min', label: 'Avg. Wait Saved' },
  { value: '4.8★', label: 'Patient Rating' },
]

const Home = () => {
  const { user } = useAuth()

  return (
    <div className="page" style={{ paddingTop: 64 }}>
      {/* Hero */}
      <section style={styles.hero}>
        <div className="container" style={styles.heroInner}>
          <div style={styles.heroContent}>
            <div style={styles.heroBadge}>
              <span className="pulse-dot" />
              <span>Real-time queue tracking</span>
            </div>

            <h1 style={styles.heroTitle}>
              Skip the Wait.<br />
              <span style={styles.heroAccent}>See Your Doctor</span><br />
              On Time.
            </h1>

            <p style={styles.heroDesc}>
              MedQueue connects you with verified doctors, lets you book appointments instantly,
              and tracks your queue position in real-time — so you're never left wondering.
            </p>

            <div style={styles.heroCTAs}>
              {user ? (
                <Link to="/doctors" className="btn btn-primary btn-lg">
                  Find a Doctor →
                </Link>
              ) : (
                <>
                  <Link to="/register" className="btn btn-primary btn-lg">
                    Get Started Free
                  </Link>
                  <Link to="/doctors" className="btn btn-secondary btn-lg">
                    Browse Doctors
                  </Link>
                </>
              )}
            </div>

            {/* Stats */}
            <div style={styles.statsRow}>
              {STATS.map((s) => (
                <div key={s.label} style={styles.statItem}>
                  <span style={styles.statValue}>{s.value}</span>
                  <span style={styles.statLabel}>{s.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Hero visual */}
          <div style={styles.heroVisual}>
            <QueueWidget />
          </div>
        </div>
      </section>

      {/* Specializations */}
      <section style={styles.section}>
        <div className="container">
          <p className="section-tag">Departments</p>
          <h2 style={styles.sectionTitle}>Browse by Specialization</h2>
          <div style={styles.specGrid}>
            {SPECIALIZATIONS.map((spec) => (
              <Link
                to={`/doctors?specialization=${spec.name}`}
                key={spec.name}
                style={styles.specCard}
                className="card card-hover"
              >
                <span style={styles.specIcon}>{spec.icon}</span>
                <span style={styles.specName}>{spec.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section style={{ ...styles.section, background: 'var(--bg-secondary)', padding: '80px 0' }}>
        <div className="container">
          <p className="section-tag">How it works</p>
          <h2 style={styles.sectionTitle}>Queue Management, Simplified</h2>
          <div style={styles.stepsGrid}>
            {[
              { step: '01', icon: '🔍', title: 'Find a Doctor', desc: 'Search by specialization, location, or name. See live queue status and availability.' },
              { step: '02', icon: '📅', title: 'Book a Slot', desc: 'Pick your preferred time slot. Get an instant queue token number and confirmation email.' },
              { step: '03', icon: '📍', title: 'Track in Real-time', desc: 'Watch your position update live. Get notified when you\'re next. No more waiting rooms.' },
            ].map((s) => (
              <div key={s.step} className="card" style={styles.stepCard}>
                <div style={styles.stepNumber}>{s.step}</div>
                <div style={styles.stepIcon}>{s.icon}</div>
                <h3 style={styles.stepTitle}>{s.title}</h3>
                <p style={styles.stepDesc}>{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      {!user && (
        <section style={styles.ctaSection}>
          <div className="container" style={{ textAlign: 'center' }}>
            <h2 style={{ fontSize: 36, fontWeight: 800, marginBottom: 16 }}>
              Ready to skip the queue?
            </h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 32 }}>
              Join thousands of patients who've saved hours of waiting time.
            </p>
            <div style={{ display: 'flex', gap: 16, justifyContent: 'center' }}>
              <Link to="/register" className="btn btn-primary btn-lg">Create Free Account</Link>
              <Link to="/login" className="btn btn-secondary btn-lg">Sign In</Link>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}

// Queue widget visual demo
const QueueWidget = () => (
  <div style={qStyles.widget}>
    <div style={qStyles.widgetHeader}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span className="pulse-dot" />
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
          Live Queue — Dr. Priya Sharma
        </span>
      </div>
      <span className="badge badge-green">● Open</span>
    </div>
    <div style={qStyles.nowServing}>
      <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>NOW SERVING</span>
      <span className="mono" style={{ fontSize: 40, fontWeight: 700, color: 'var(--accent-cyan)', textShadow: '0 0 30px rgba(0,212,255,0.5)' }}>A-023</span>
    </div>
    <div style={qStyles.tokenRow}>
      {['A-024', 'A-025', 'A-026', 'A-027'].map((t, i) => (
        <div key={t} style={{ ...qStyles.token, opacity: 1 - i * 0.18 }}>
          <span className="mono" style={{ fontSize: 13, fontWeight: 600 }}>{t}</span>
          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>~{(i + 1) * 15}m</span>
        </div>
      ))}
    </div>
    <div style={qStyles.myToken}>
      <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Your Token</span>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span className="mono" style={{ fontSize: 18, fontWeight: 700, color: 'var(--accent-amber)' }}>A-027</span>
        <span className="badge badge-amber">4th in line</span>
      </div>
      <span style={{ fontSize: 12, color: 'var(--accent-amber)' }}>Est. wait: ~60 min</span>
    </div>
  </div>
)

const qStyles = {
  widget: {
    background: 'var(--bg-card)',
    border: '1px solid var(--border-light)',
    borderRadius: 'var(--radius-xl)',
    padding: 24,
    width: '100%',
    maxWidth: 360,
    boxShadow: 'var(--shadow-cyan)',
  },
  widgetHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  nowServing: {
    textAlign: 'center',
    padding: '20px 0',
    borderBottom: '1px solid var(--border)',
    marginBottom: 16,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 6,
  },
  tokenRow: {
    display: 'flex',
    gap: 8,
    marginBottom: 16,
    flexWrap: 'wrap',
  },
  token: {
    background: 'var(--bg-secondary)',
    border: '1px solid var(--border)',
    borderRadius: 8,
    padding: '8px 12px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    flex: 1,
  },
  myToken: {
    background: 'rgba(245,158,11,0.08)',
    border: '1px solid rgba(245,158,11,0.2)',
    borderRadius: 'var(--radius-md)',
    padding: '14px 16px',
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
}

const styles = {
  hero: {
    minHeight: 'calc(100vh - 64px)',
    display: 'flex',
    alignItems: 'center',
    background: 'radial-gradient(ellipse at 20% 50%, rgba(0,212,255,0.05) 0%, transparent 60%), radial-gradient(ellipse at 80% 20%, rgba(14,165,233,0.07) 0%, transparent 60%)',
    padding: '80px 0',
  },
  heroInner: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 60,
    alignItems: 'center',
  },
  heroContent: {
    display: 'flex',
    flexDirection: 'column',
    gap: 0,
  },
  heroBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 8,
    background: 'rgba(0,212,255,0.08)',
    border: '1px solid rgba(0,212,255,0.2)',
    borderRadius: 99,
    padding: '6px 14px',
    fontSize: 13,
    fontWeight: 600,
    color: 'var(--accent-cyan)',
    marginBottom: 24,
    width: 'fit-content',
  },
  heroTitle: {
    fontSize: 52,
    fontWeight: 800,
    lineHeight: 1.1,
    letterSpacing: '-2px',
    marginBottom: 24,
  },
  heroAccent: {
    background: 'linear-gradient(135deg, var(--accent-cyan), var(--accent-blue))',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  },
  heroDesc: {
    fontSize: 16,
    color: 'var(--text-secondary)',
    lineHeight: 1.7,
    maxWidth: 480,
    marginBottom: 32,
  },
  heroCTAs: {
    display: 'flex',
    gap: 12,
    marginBottom: 48,
    flexWrap: 'wrap',
  },
  statsRow: {
    display: 'flex',
    gap: 0,
    flexWrap: 'wrap',
  },
  statItem: {
    display: 'flex',
    flexDirection: 'column',
    paddingRight: 32,
    borderRight: '1px solid var(--border)',
    marginRight: 32,
    '&:last-child': { borderRight: 'none' },
  },
  statValue: {
    fontSize: 24,
    fontWeight: 800,
    color: 'var(--text-primary)',
  },
  statLabel: {
    fontSize: 12,
    color: 'var(--text-muted)',
    marginTop: 2,
  },
  heroVisual: {
    display: 'flex',
    justifyContent: 'center',
  },
  section: {
    padding: '80px 0',
  },
  sectionTitle: {
    fontSize: 32,
    fontWeight: 800,
    letterSpacing: '-1px',
    marginBottom: 40,
  },
  specGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: 16,
  },
  specCard: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 10,
    padding: '24px 16px',
    textDecoration: 'none',
    cursor: 'pointer',
    textAlign: 'center',
  },
  specIcon: {
    fontSize: 32,
  },
  specName: {
    fontSize: 13,
    fontWeight: 600,
    color: 'var(--text-primary)',
  },
  stepsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: 24,
  },
  stepCard: {
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  stepNumber: {
    fontFamily: 'JetBrains Mono',
    fontSize: 11,
    fontWeight: 700,
    color: 'var(--accent-cyan)',
    letterSpacing: 2,
  },
  stepIcon: { fontSize: 28 },
  stepTitle: {
    fontSize: 18,
    fontWeight: 700,
  },
  stepDesc: {
    fontSize: 14,
    color: 'var(--text-secondary)',
    lineHeight: 1.6,
  },
  ctaSection: {
    padding: '80px 0',
  },
}

export default Home
import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'

const Login = () => {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from?.pathname || '/'

  const [form, setForm] = useState({ email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})

  const validate = () => {
    const e = {}
    if (!form.email) e.email = 'Email is required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Invalid email'
    if (!form.password) e.password = 'Password is required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return
    setLoading(true)
    try {
      const user = await login(form.email, form.password)
      toast.success(`Welcome back, ${user.name.split(' ')[0]}!`)
      navigate(user.role === 'doctor' ? '/doctor-dashboard' : from)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  const fillDemo = (role) => {
    if (role === 'patient') setForm({ email: 'patient@medqueue.com', password: 'patient123' })
    else setForm({ email: 'priya.sharma@medqueue.com', password: 'doctor123' })
  }

  return (
    <div className="page" style={styles.page}>
      <div style={styles.container}>
        {/* Left panel */}
        <div style={styles.leftPanel}>
          <div style={styles.leftContent}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>⚕️</div>
            <h2 style={styles.leftTitle}>Welcome Back</h2>
            <p style={styles.leftDesc}>
              Sign in to book appointments, track your queue, and manage your health.
            </p>
            <div style={styles.demoBox}>
              <p style={{ fontSize: 13, fontWeight: 600, marginBottom: 12, color: 'var(--text-secondary)' }}>
                🧪 Quick Demo Access
              </p>
              <button onClick={() => fillDemo('patient')} style={styles.demoBtn}>
                <span>👤</span> Patient Demo
              </button>
              <button onClick={() => fillDemo('doctor')} style={styles.demoBtn}>
                <span>🩺</span> Doctor Demo
              </button>
            </div>
          </div>
        </div>

        {/* Right panel - form */}
        <div style={styles.rightPanel}>
          <div style={styles.formCard} className="fade-in">
            <h1 style={styles.formTitle}>Sign In</h1>
            <p style={styles.formSubtitle}>
              Don't have an account? <Link to="/register" style={styles.link}>Create one free</Link>
            </p>

            <form onSubmit={handleSubmit} style={styles.form}>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input
                  type="email"
                  className={`form-input ${errors.email ? 'error' : ''}`}
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
                {errors.email && <span className="form-error">{errors.email}</span>}
              </div>

              <div className="form-group">
                <label className="form-label">Password</label>
                <input
                  type="password"
                  className={`form-input ${errors.password ? 'error' : ''}`}
                  placeholder="••••••••"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
                {errors.password && <span className="form-error">{errors.password}</span>}
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-lg btn-full"
                disabled={loading}
                style={{ marginTop: 8 }}
              >
                {loading ? <><span className="spinner" /> Signing in...</> : 'Sign In →'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}

const styles = {
  page: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    padding: '80px 0 40px',
  },
  container: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    minHeight: 600,
    maxWidth: 900,
    width: '100%',
    margin: '0 24px',
    borderRadius: 'var(--radius-xl)',
    overflow: 'hidden',
    border: '1px solid var(--border)',
    boxShadow: 'var(--shadow-lg)',
  },
  leftPanel: {
    background: 'linear-gradient(135deg, #060d18 0%, #0a1828 50%, #061420 100%)',
    padding: 48,
    display: 'flex',
    alignItems: 'center',
    borderRight: '1px solid var(--border)',
  },
  leftContent: {
    display: 'flex',
    flexDirection: 'column',
  },
  leftTitle: {
    fontSize: 32,
    fontWeight: 800,
    marginBottom: 12,
    letterSpacing: '-1px',
  },
  leftDesc: {
    fontSize: 15,
    color: 'var(--text-secondary)',
    lineHeight: 1.6,
    marginBottom: 32,
  },
  demoBox: {
    background: 'rgba(0,212,255,0.05)',
    border: '1px solid rgba(0,212,255,0.15)',
    borderRadius: 'var(--radius-md)',
    padding: 20,
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  demoBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    background: 'rgba(255,255,255,0.05)',
    border: '1px solid var(--border)',
    borderRadius: 8,
    padding: '10px 14px',
    color: 'var(--text-primary)',
    fontSize: 14,
    cursor: 'pointer',
    transition: 'background 0.2s',
    textAlign: 'left',
  },
  rightPanel: {
    background: 'var(--bg-card)',
    padding: 48,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  formCard: {
    width: '100%',
    maxWidth: 360,
  },
  formTitle: {
    fontSize: 28,
    fontWeight: 800,
    marginBottom: 8,
    letterSpacing: '-0.5px',
  },
  formSubtitle: {
    fontSize: 14,
    color: 'var(--text-secondary)',
    marginBottom: 32,
  },
  link: {
    color: 'var(--accent-cyan)',
    fontWeight: 600,
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: 20,
  },
}

export default Login
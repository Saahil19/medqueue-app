import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import API from '../api/axios'
import { useAuth } from '../context/AuthContext'

const SPECIALIZATIONS = [
  'Cardiology', 'Neurology', 'Dermatology', 'Orthopedics', 'Pediatrics',
  'General Medicine', 'Ophthalmology', 'Dentistry', 'Psychiatry',
  'Gynecology', 'Oncology', 'Radiology', 'ENT', 'Urology', 'Nephrology',
  'Endocrinology', 'Gastroenterology', 'Pulmonology', 'Rheumatology',
]

const Register = () => {
  const { register } = useAuth()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    name: '', email: '', password: '', confirmPassword: '',
    role: 'patient', phone: '', gender: '', bloodGroup: '',
    // Doctor-specific
    specialization: '', experience: '', consultationFee: '', hospital: '', location: '',
  })
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState({})
  const [step, setStep] = useState(1)

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const validateStep1 = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'Name is required'
    if (!form.email) e.email = 'Email is required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Invalid email'
    if (!form.password) e.password = 'Password is required'
    else if (form.password.length < 6) e.password = 'Min 6 characters'
    if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const validateStep2 = () => {
    if (form.role !== 'doctor') return true
    const e = {}
    if (!form.specialization) e.specialization = 'Specialization is required'
    if (!form.experience) e.experience = 'Experience is required'
    if (!form.consultationFee) e.consultationFee = 'Consultation fee is required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleNext = () => {
    if (validateStep1()) setStep(2)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validateStep2()) return

    setLoading(true)
    try {
      // 1. Register user account
      const user = await register({
        name: form.name,
        email: form.email,
        password: form.password,
        role: form.role,
        phone: form.phone,
      })

      // 2. If doctor, also auto-create the doctor profile
      if (user.role === 'doctor') {
        try {
          await API.post('/doctors/profile', {
            specialization: form.specialization,
            experience: Number(form.experience),
            consultationFee: Number(form.consultationFee),
            hospital: form.hospital,
            location: form.location,
          })
        } catch (profileErr) {
          console.warn('Profile creation failed (non-fatal):', profileErr.message)
          toast('Account created! Please finish your profile in the dashboard.', { icon: '⚕️' })
        }
      }

      toast.success(`Welcome to MedQueue, ${user.name.split(' ')[0]}!`)
      navigate(user.role === 'doctor' ? '/doctor-dashboard' : '/doctors')
    } catch (err) {
      console.error('Registration error:', err)
      const msg = err.response?.data?.message || err.message || 'Registration failed'
      if (msg.includes('already exists')) {
        toast.error('This email is already registered. Try signing in instead.', { duration: 5000 })
      } else if (!err.response) {
        toast.error('Cannot reach server. Make sure the backend is running on port 5000.', { duration: 6000 })
      } else {
        toast.error(msg)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page" style={styles.page}>
      <div style={styles.card} className="fade-in card">
        {/* Header */}
        <div style={styles.header}>
          <Link to="/" style={styles.logoLink}>
            <span style={{ fontSize: 24 }}>⚕</span>
            <span style={{ fontSize: 18, fontWeight: 800 }}>Med<span style={{ color: 'var(--accent-cyan)' }}>Queue</span></span>
          </Link>
          <h1 style={styles.title}>Create Account</h1>
          <p style={styles.sub}>Already have one? <Link to="/login" style={styles.link}>Sign in</Link></p>
        </div>

        {/* Role toggle */}
        <div style={styles.roleToggle}>
          {['patient', 'doctor'].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => { set('role', r); setErrors({}) }}
              style={{
                ...styles.roleBtn,
                ...(form.role === r ? styles.roleBtnActive : {}),
              }}
            >
              {r === 'patient' ? '👤 Patient' : '🩺 Doctor'}
            </button>
          ))}
        </div>

        {/* Step indicator */}
        <div style={styles.steps}>
          <div style={{ ...styles.stepDot, ...(step >= 1 ? styles.stepDotActive : {}) }}>1</div>
          <div style={styles.stepLine} />
          <div style={{ ...styles.stepDot, ...(step >= 2 ? styles.stepDotActive : {}) }}>2</div>
        </div>

        <form onSubmit={handleSubmit}>
          {/* ── STEP 1: Account Details ── */}
          {step === 1 ? (
            <div style={styles.formGrid}>
              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-label">Full Name</label>
                <input className={`form-input ${errors.name ? 'error' : ''}`}
                  placeholder={form.role === 'doctor' ? 'Dr. Hemant Desai' : 'Rahul Sharma'}
                  value={form.name} onChange={(e) => set('name', e.target.value)} />
                {errors.name && <span className="form-error">{errors.name}</span>}
              </div>

              <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                <label className="form-label">Email Address</label>
                <input type="email" className={`form-input ${errors.email ? 'error' : ''}`}
                  placeholder="you@example.com"
                  value={form.email} onChange={(e) => set('email', e.target.value)} />
                {errors.email && <span className="form-error">{errors.email}</span>}
              </div>

              <div className="form-group">
                <label className="form-label">Password</label>
                <input type="password" className={`form-input ${errors.password ? 'error' : ''}`}
                  placeholder="Min 6 characters"
                  value={form.password} onChange={(e) => set('password', e.target.value)} />
                {errors.password && <span className="form-error">{errors.password}</span>}
              </div>

              <div className="form-group">
                <label className="form-label">Confirm Password</label>
                <input type="password" className={`form-input ${errors.confirmPassword ? 'error' : ''}`}
                  placeholder="Repeat password"
                  value={form.confirmPassword} onChange={(e) => set('confirmPassword', e.target.value)} />
                {errors.confirmPassword && <span className="form-error">{errors.confirmPassword}</span>}
              </div>

              <button type="button" onClick={handleNext} className="btn btn-primary btn-lg btn-full" style={{ gridColumn: '1 / -1', marginTop: 8 }}>
                Continue →
              </button>
            </div>
          ) : (
            /* ── STEP 2: Profile Details ── */
            <div style={styles.formGrid}>

              {/* ── PATIENT FIELDS ── */}
              {form.role === 'patient' && (
                <>
                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Phone Number <span style={{ color: 'var(--text-muted)' }}>(optional)</span></label>
                    <input className="form-input" placeholder="+91 98765 43210"
                      value={form.phone} onChange={(e) => set('phone', e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Gender</label>
                    <select className="form-input" value={form.gender} onChange={(e) => set('gender', e.target.value)}
                      style={{ background: 'var(--bg-input)' }}>
                      <option value="">Select gender</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Blood Group</label>
                    <select className="form-input" value={form.bloodGroup} onChange={(e) => set('bloodGroup', e.target.value)}
                      style={{ background: 'var(--bg-input)' }}>
                      <option value="">Select blood group</option>
                      {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((b) => (
                        <option key={b} value={b}>{b}</option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              {/* ── DOCTOR FIELDS ── */}
              {form.role === 'doctor' && (
                <>
                  <div style={{
                    gridColumn: '1 / -1',
                    background: 'rgba(0,212,255,0.07)',
                    border: '1px solid rgba(0,212,255,0.2)',
                    borderRadius: 10, padding: '10px 14px',
                    fontSize: 13, color: 'var(--text-secondary)',
                  }}>
                    🩺 <strong style={{ color: 'var(--accent-cyan)' }}>Doctor Profile Setup</strong> — Fill in your details so patients can find and book you.
                  </div>

                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Specialization <span style={{ color: 'var(--accent-red)' }}>*</span></label>
                    <select className={`form-input ${errors.specialization ? 'error' : ''}`}
                      value={form.specialization} onChange={(e) => set('specialization', e.target.value)}
                      style={{ background: 'var(--bg-input)' }}>
                      <option value="">Select your specialization</option>
                      {SPECIALIZATIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    {errors.specialization && <span className="form-error">{errors.specialization}</span>}
                  </div>

                  <div className="form-group">
                    <label className="form-label">Years of Experience <span style={{ color: 'var(--accent-red)' }}>*</span></label>
                    <input type="number" min="0" max="60" className={`form-input ${errors.experience ? 'error' : ''}`}
                      placeholder="e.g. 8"
                      value={form.experience} onChange={(e) => set('experience', e.target.value)} />
                    {errors.experience && <span className="form-error">{errors.experience}</span>}
                  </div>

                  <div className="form-group">
                    <label className="form-label">Consultation Fee (₹) <span style={{ color: 'var(--accent-red)' }}>*</span></label>
                    <input type="number" min="0" className={`form-input ${errors.consultationFee ? 'error' : ''}`}
                      placeholder="e.g. 500"
                      value={form.consultationFee} onChange={(e) => set('consultationFee', e.target.value)} />
                    {errors.consultationFee && <span className="form-error">{errors.consultationFee}</span>}
                  </div>

                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Hospital / Clinic <span style={{ color: 'var(--text-muted)' }}>(optional)</span></label>
                    <input className="form-input" placeholder="e.g. Apollo Hospital"
                      value={form.hospital} onChange={(e) => set('hospital', e.target.value)} />
                  </div>

                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">City / Location <span style={{ color: 'var(--text-muted)' }}>(optional)</span></label>
                    <input className="form-input" placeholder="e.g. Mumbai"
                      value={form.location} onChange={(e) => set('location', e.target.value)} />
                  </div>

                  <div className="form-group" style={{ gridColumn: '1 / -1' }}>
                    <label className="form-label">Phone Number <span style={{ color: 'var(--text-muted)' }}>(optional)</span></label>
                    <input className="form-input" placeholder="+91 98765 43210"
                      value={form.phone} onChange={(e) => set('phone', e.target.value)} />
                  </div>
                </>
              )}

              <div style={{ gridColumn: '1 / -1', display: 'flex', gap: 12, marginTop: 8 }}>
                <button type="button" onClick={() => setStep(1)} className="btn btn-secondary btn-lg" style={{ flex: 1 }}>
                  ← Back
                </button>
                <button type="submit" className="btn btn-primary btn-lg" style={{ flex: 2 }} disabled={loading}>
                  {loading ? <><span className="spinner" /> Creating...</> : '🎉 Create Account'}
                </button>
              </div>
            </div>
          )}
        </form>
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
    padding: '90px 24px 40px',
  },
  card: {
    width: '100%',
    maxWidth: 520,
    padding: 40,
  },
  header: {
    textAlign: 'center',
    marginBottom: 28,
  },
  logoLink: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 8,
    marginBottom: 20,
    textDecoration: 'none',
  },
  title: {
    fontSize: 28,
    fontWeight: 800,
    letterSpacing: '-0.5px',
    marginBottom: 8,
  },
  sub: {
    fontSize: 14,
    color: 'var(--text-secondary)',
  },
  link: {
    color: 'var(--accent-cyan)',
    fontWeight: 600,
  },
  roleToggle: {
    display: 'flex',
    background: 'var(--bg-secondary)',
    borderRadius: 'var(--radius-md)',
    padding: 4,
    gap: 4,
    marginBottom: 24,
    border: '1px solid var(--border)',
  },
  roleBtn: {
    flex: 1,
    padding: '10px 0',
    borderRadius: 8,
    background: 'transparent',
    border: 'none',
    cursor: 'pointer',
    fontSize: 14,
    fontWeight: 500,
    color: 'var(--text-secondary)',
    transition: 'all 0.2s',
  },
  roleBtnActive: {
    background: 'var(--bg-card)',
    color: 'var(--text-primary)',
    boxShadow: 'var(--shadow-sm)',
    border: '1px solid var(--border-light)',
  },
  steps: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 0,
    marginBottom: 28,
  },
  stepDot: {
    width: 32, height: 32,
    borderRadius: '50%',
    background: 'var(--bg-secondary)',
    border: '2px solid var(--border)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: 13, fontWeight: 700,
    color: 'var(--text-muted)',
    transition: 'all 0.3s',
  },
  stepDotActive: {
    background: 'var(--accent-cyan)',
    borderColor: 'var(--accent-cyan)',
    color: '#000',
    boxShadow: '0 0 16px rgba(0,212,255,0.4)',
  },
  stepLine: {
    flex: 1,
    height: 2,
    background: 'var(--border)',
    maxWidth: 80,
    margin: '0 8px',
  },
  formGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 16,
  },
}

export default Register
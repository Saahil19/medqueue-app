import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const Navbar = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/')
    setMenuOpen(false)
  }

  const initials = user?.name
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)

  const isActive = (path) => location.pathname === path

  return (
    <nav style={styles.nav}>
      <div className="container" style={styles.inner}>
        {/* Logo */}
        <Link to="/" style={styles.logo}>
          <span style={styles.logoIcon}>⚕</span>
          <span style={styles.logoText}>Med<span style={{ color: 'var(--accent-cyan)' }}>Queue</span></span>
        </Link>

        {/* Desktop nav links */}
        <div style={styles.links}>
          <Link to="/doctors" style={{ ...styles.link, ...(isActive('/doctors') ? styles.linkActive : {}) }}>
            Find Doctors
          </Link>
          {user?.role === 'patient' && (
            <Link to="/my-appointments" style={{ ...styles.link, ...(isActive('/my-appointments') ? styles.linkActive : {}) }}>
              My Appointments
            </Link>
          )}
          {user?.role === 'doctor' && (
            <Link to="/doctor-dashboard" style={{ ...styles.link, ...(isActive('/doctor-dashboard') ? styles.linkActive : {}) }}>
              Dashboard
            </Link>
          )}
        </div>

        {/* Right actions */}
        <div style={styles.actions}>
          {user ? (
            <div style={styles.userMenu}>
              <button
                onClick={() => setMenuOpen(!menuOpen)}
                style={styles.userBtn}
              >
                <div className="avatar avatar-sm">
                  {initials}
                </div>
                <span style={styles.userName}>{user.name.split(' ')[0]}</span>
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" style={{ transform: menuOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}>
                  <path d="M2 4l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>

              {menuOpen && (
                <div style={styles.dropdown}>
                  <div style={styles.dropdownHeader}>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{user.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{user.email}</div>
                    <span className={`badge ${user.role === 'doctor' ? 'badge-purple' : 'badge-cyan'}`} style={{ marginTop: 6 }}>
                      {user.role}
                    </span>
                  </div>
                  <div style={styles.dropdownDivider} />
                  {user.role === 'patient' && (
                    <Link to="/my-appointments" style={styles.dropdownItem} onClick={() => setMenuOpen(false)}>
                      📋 My Appointments
                    </Link>
                  )}
                  {user.role === 'doctor' && (
                    <Link to="/doctor-dashboard" style={styles.dropdownItem} onClick={() => setMenuOpen(false)}>
                      🏥 My Dashboard
                    </Link>
                  )}
                  <div style={styles.dropdownDivider} />
                  <button onClick={handleLogout} style={styles.dropdownItem}>
                    🚪 Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', gap: 10 }}>
              <Link to="/login" className="btn btn-ghost btn-sm">Sign In</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Get Started</Link>
            </div>
          )}
        </div>
      </div>

      {/* Overlay for dropdown close */}
      {menuOpen && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 99 }}
          onClick={() => setMenuOpen(false)}
        />
      )}
    </nav>
  )
}

const styles = {
  nav: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    background: 'rgba(8, 13, 20, 0.85)',
    backdropFilter: 'blur(20px)',
    borderBottom: '1px solid var(--border)',
    height: 64,
  },
  inner: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 64,
  },
  logo: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    textDecoration: 'none',
  },
  logoIcon: {
    fontSize: 22,
    filter: 'drop-shadow(0 0 8px rgba(0,212,255,0.6))',
  },
  logoText: {
    fontSize: 20,
    fontWeight: 800,
    letterSpacing: '-0.5px',
    color: 'var(--text-primary)',
  },
  links: {
    display: 'flex',
    gap: 4,
    alignItems: 'center',
  },
  link: {
    padding: '6px 14px',
    borderRadius: 'var(--radius-sm)',
    fontSize: 14,
    fontWeight: 500,
    color: 'var(--text-secondary)',
    transition: 'color 0.2s',
    textDecoration: 'none',
  },
  linkActive: {
    color: 'var(--accent-cyan)',
    background: 'rgba(0,212,255,0.08)',
  },
  actions: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
  },
  userMenu: {
    position: 'relative',
  },
  userBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-md)',
    padding: '6px 12px 6px 6px',
    cursor: 'pointer',
    color: 'var(--text-primary)',
    transition: 'border-color 0.2s',
  },
  userName: {
    fontSize: 14,
    fontWeight: 500,
  },
  dropdown: {
    position: 'absolute',
    top: 'calc(100% + 8px)',
    right: 0,
    background: 'var(--bg-card)',
    border: '1px solid var(--border-light)',
    borderRadius: 'var(--radius-lg)',
    minWidth: 220,
    boxShadow: 'var(--shadow-lg)',
    overflow: 'hidden',
    zIndex: 100,
    animation: 'fadeIn 0.15s ease',
  },
  dropdownHeader: {
    padding: '16px 16px 12px',
  },
  dropdownDivider: {
    height: 1,
    background: 'var(--border)',
    margin: '4px 0',
  },
  dropdownItem: {
    display: 'block',
    width: '100%',
    textAlign: 'left',
    padding: '10px 16px',
    fontSize: 14,
    color: 'var(--text-secondary)',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    transition: 'background 0.15s, color 0.15s',
    textDecoration: 'none',
  },
}

export default Navbar
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import API from '../api/axios'
import { useAuth } from '../context/AuthContext'
import AppointmentCard from '../components/AppointmentCard'

const TABS = [
  { value: 'all', label: 'All' },
  { value: 'confirmed', label: 'Upcoming' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
]

const PatientDashboard = () => {
  const { user } = useAuth()
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('all')

  const fetchAppointments = async () => {
    setLoading(true)
    try {
      const params = activeTab !== 'all' ? `?status=${activeTab}` : ''
      const { data } = await API.get(`/appointments/my-appointments${params}`)
      setAppointments(data.appointments)
    } catch {
      toast.error('Failed to load appointments')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchAppointments() }, [activeTab])

  const handleCancel = async (id) => {
    if (!confirm('Cancel this appointment?')) return
    try {
      await API.put(`/appointments/${id}/cancel`, { reason: 'Cancelled by patient' })
      toast.success('Appointment cancelled')
      fetchAppointments()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to cancel')
    }
  }

  const upcomingCount = appointments.filter((a) => ['confirmed', 'in-queue', 'in-progress'].includes(a.status)).length

  return (
    <div className="page">
      <div className="container">
        {/* Header */}
        <div className="page-header">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
            <div>
              <p className="section-tag">Patient Portal</p>
              <h1 className="page-title">My Appointments</h1>
              <p className="page-subtitle">
                Welcome back, <strong style={{ color: 'var(--text-primary)' }}>{user?.name}</strong>
                {user?.bloodGroup && <span style={{ marginLeft: 8 }} className="badge badge-red">{user.bloodGroup}</span>}
              </p>
            </div>
            <Link to="/doctors" className="btn btn-primary">+ Book Appointment</Link>
          </div>
        </div>

        {/* Summary cards */}
        <div style={styles.summaryGrid}>
          {[
            { label: 'Total Booked', value: appointments.length, icon: '📋', color: 'var(--accent-blue)' },
            { label: 'Upcoming', value: upcomingCount, icon: '📅', color: 'var(--accent-cyan)' },
            { label: 'Completed', value: appointments.filter((a) => a.status === 'completed').length, icon: '✅', color: 'var(--accent-emerald)' },
            { label: 'Cancelled', value: appointments.filter((a) => a.status === 'cancelled').length, icon: '✖', color: 'var(--accent-red)' },
          ].map((s) => (
            <div key={s.label} className="card" style={styles.summaryCard}>
              <span style={{ fontSize: 28 }}>{s.icon}</span>
              <span style={{ fontSize: 30, fontWeight: 800, color: s.color }}>{s.value}</span>
              <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{s.label}</span>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div style={styles.tabs}>
          {TABS.map((tab) => (
            <button
              key={tab.value}
              onClick={() => setActiveTab(tab.value)}
              style={{
                ...styles.tab,
                ...(activeTab === tab.value ? styles.tabActive : {}),
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* List */}
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
            <div className="spinner spinner-lg" />
          </div>
        ) : appointments.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            <div className="empty-state-title">No appointments found</div>
            <p>Book your first appointment with one of our verified doctors</p>
            <Link to="/doctors" className="btn btn-primary" style={{ marginTop: 20 }}>
              Find a Doctor
            </Link>
          </div>
        ) : (
          <div style={styles.appointmentsList}>
            {appointments.map((apt) => (
              <AppointmentCard
                key={apt._id}
                appointment={apt}
                onCancel={handleCancel}
                showDoctor={true}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

const styles = {
  summaryGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: 16,
    marginBottom: 32,
  },
  summaryCard: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 6,
    padding: '24px 16px',
    textAlign: 'center',
  },
  tabs: {
    display: 'flex',
    gap: 4,
    marginBottom: 24,
    background: 'var(--bg-card)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-md)',
    padding: 4,
    width: 'fit-content',
  },
  tab: {
    padding: '8px 20px',
    borderRadius: 8,
    background: 'transparent',
    border: 'none',
    cursor: 'pointer',
    fontSize: 14,
    fontWeight: 500,
    color: 'var(--text-secondary)',
    transition: 'all 0.2s',
  },
  tabActive: {
    background: 'rgba(0,212,255,0.1)',
    color: 'var(--accent-cyan)',
  },
  appointmentsList: {
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
    marginBottom: 40,
  },
}

export default PatientDashboard
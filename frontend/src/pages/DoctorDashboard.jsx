import { useState, useEffect, useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { format } from 'date-fns'
import toast from 'react-hot-toast'
import { io as socketIO } from 'socket.io-client'
import API from '../api/axios'
import { useAuth } from '../context/AuthContext'
import QueueCard from '../components/QueueCard'
import AppointmentCard from '../components/AppointmentCard'

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000'

const StatCard = ({ icon, label, value, color }) => (
  <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '20px 24px' }}>
    <div style={{
      width: 52, height: 52, borderRadius: 14,
      background: `${color}18`, border: `1px solid ${color}30`,
      display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, flexShrink: 0,
    }}>
      {icon}
    </div>
    <div>
      <div style={{ fontSize: 28, fontWeight: 800, color, lineHeight: 1 }}>{value}</div>
      <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>{label}</div>
    </div>
  </div>
)

const TABS = [
  { value: 'queue',        label: '📋 Live Queue' },
  { value: 'appointments', label: '📅 All Appointments' },
  { value: 'profile',      label: '⚕ My Profile' },
]

const DoctorDashboard = () => {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [doctorProfile, setDoctorProfile] = useState(null)
  const [profileLoading, setProfileLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('queue')

  // Queue state
  const [queue, setQueue] = useState([])
  const [queueLoading, setQueueLoading] = useState(false)
  const [stats, setStats] = useState({ total: 0, waiting: 0, inProgress: 0, completed: 0, cancelled: 0 })

  // Appointments state
  const [appointments, setAppointments] = useState([])
  const [apptLoading, setApptLoading] = useState(false)

  // Profile edit state
  const [editing, setEditing] = useState(false)
  const [profileForm, setProfileForm] = useState({})
  const [saving, setSaving] = useState(false)

  // ─── Fetch doctor profile ─────────────────────────────────────────────────
  const fetchProfile = useCallback(async () => {
    setProfileLoading(true)
    try {
      const { data } = await API.get('/doctors/my-profile')
      setDoctorProfile(data.doctor)
      setProfileForm({
        specialization: data.doctor.specialization,
        experience: data.doctor.experience,
        consultationFee: data.doctor.consultationFee,
        hospital: data.doctor.hospital || '',
        location: data.doctor.location || '',
        bio: data.doctor.bio || '',
        availability: data.doctor.availability || [],
      })
    } catch (err) {
      if (err.response?.status === 404) {
        // No profile yet — show creation form
        setDoctorProfile(null)
      } else {
        toast.error('Failed to load doctor profile')
      }
    } finally {
      setProfileLoading(false)
    }
  }, [])

  // ─── Fetch live queue ─────────────────────────────────────────────────────
  const fetchQueue = useCallback(async () => {
    if (!doctorProfile) return
    setQueueLoading(true)
    try {
      const [queueRes, statsRes] = await Promise.all([
        API.get(`/queue/${doctorProfile._id}`),
        API.get(`/queue/${doctorProfile._id}/stats`),
      ])
      setQueue(queueRes.data.queue)
      setStats(statsRes.data.stats)
    } catch {
      toast.error('Failed to load queue')
    } finally {
      setQueueLoading(false)
    }
  }, [doctorProfile])

  // ─── Fetch appointments ───────────────────────────────────────────────────
  const fetchAppointments = useCallback(async () => {
    setApptLoading(true)
    try {
      const { data } = await API.get('/appointments/doctor-appointments')
      setAppointments(data.appointments)
    } catch {
      toast.error('Failed to load appointments')
    } finally {
      setApptLoading(false)
    }
  }, [])

  useEffect(() => { fetchProfile() }, [fetchProfile])
  useEffect(() => {
    if (activeTab === 'queue') fetchQueue()
    if (activeTab === 'appointments') fetchAppointments()
  }, [activeTab, fetchQueue, fetchAppointments])

  // ─── Socket.IO ────────────────────────────────────────────────────────────
  useEffect(() => {
    const socket = socketIO(SOCKET_URL, { transports: ['websocket'] })
    socket.emit('join-doctor-room', user._id)
    socket.on('new-appointment', () => { fetchQueue(); fetchAppointments() })
    socket.on('queue-update', () => fetchQueue())
    return () => socket.disconnect()
  }, [user._id])

  // ─── Status change ────────────────────────────────────────────────────────
  const handleStatusChange = async (appointmentId, newStatus) => {
    try {
      await API.put(`/appointments/${appointmentId}/status`, { status: newStatus })
      toast.success(`Status updated to ${newStatus}`)
      fetchQueue()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status')
    }
  }

  // ─── Call next patient ────────────────────────────────────────────────────
  const handleCallNext = async () => {
    if (!doctorProfile) return
    try {
      const { data } = await API.post(`/queue/${doctorProfile._id}/next`)
      if (data.appointment) {
        toast.success(`Now seeing: ${data.appointment.patient?.name} (Token #${data.appointment.queueNumber})`)
      } else {
        toast(`${data.message}`, { icon: '🎉' })
      }
      fetchQueue()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to call next patient')
    }
  }

  // ─── Profile save ─────────────────────────────────────────────────────────
  const handleProfileSave = async () => {
    setSaving(true)
    try {
      const method = doctorProfile ? 'put' : 'post'
      const { data } = await API[method]('/doctors/profile', profileForm)
      setDoctorProfile(data.doctor)
      setEditing(false)
      toast.success('Profile saved!')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save profile')
    } finally {
      setSaving(false)
    }
  }

  // ─── Render ───────────────────────────────────────────────────────────────
  if (profileLoading) {
    return (
      <div className="page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="spinner spinner-lg" />
      </div>
    )
  }

  const currentPatient = queue.find((a) => a.status === 'in-progress')
  const waitingPatients = queue.filter((a) => ['confirmed', 'in-queue'].includes(a.status))

  return (
    <div className="page">
      <div className="container">
        {/* Header */}
        <div className="page-header">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
            <div>
              <p className="section-tag">Doctor Portal</p>
              <h1 className="page-title">Doctor Dashboard</h1>
              <p className="page-subtitle">
                Welcome, <strong style={{ color: 'var(--text-primary)' }}>Dr. {user?.name}</strong>
                {doctorProfile?.specialization && (
                  <span className="badge badge-cyan" style={{ marginLeft: 10 }}>
                    {doctorProfile.specialization}
                  </span>
                )}
              </p>
            </div>
            {doctorProfile && (
              <button onClick={handleCallNext} className="btn btn-primary">
                ⏭ Call Next Patient
              </button>
            )}
          </div>
        </div>

        {/* Stats */}
        {doctorProfile && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 32 }}>
            <StatCard icon="👥" label="Today Total" value={stats.total} color="var(--accent-blue)" />
            <StatCard icon="⏳" label="Waiting" value={stats.waiting} color="var(--accent-amber)" />
            <StatCard icon="🔄" label="In Progress" value={stats.inProgress} color="var(--accent-cyan)" />
            <StatCard icon="✅" label="Completed" value={stats.completed} color="var(--accent-emerald)" />
            <StatCard icon="✖️" label="Cancelled" value={stats.cancelled} color="var(--accent-red)" />
          </div>
        )}

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 4, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', padding: 4, width: 'fit-content', marginBottom: 28 }}>
          {TABS.map((tab) => (
            <button key={tab.value} onClick={() => setActiveTab(tab.value)} style={{
              padding: '8px 18px', borderRadius: 8, background: activeTab === tab.value ? 'rgba(0,212,255,0.12)' : 'transparent',
              border: 'none', cursor: 'pointer', fontSize: 13, fontWeight: 500,
              color: activeTab === tab.value ? 'var(--accent-cyan)' : 'var(--text-secondary)',
              transition: 'all 0.2s',
            }}>
              {tab.label}
            </button>
          ))}
        </div>

        {/* ── LIVE QUEUE TAB ── */}
        {activeTab === 'queue' && (
          <div className="fade-in">
            {!doctorProfile ? (
              <div className="alert alert-warning">
                ⚠️ You don't have a doctor profile yet. Go to the <button onClick={() => setActiveTab('profile')} style={{ background: 'none', border: 'none', color: 'var(--accent-amber)', cursor: 'pointer', textDecoration: 'underline', fontWeight: 600 }}>Profile tab</button> to create one.
              </div>
            ) : queueLoading ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
                <div className="spinner spinner-lg" />
              </div>
            ) : queue.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">👨‍⚕️</div>
                <div className="empty-state-title">No patients in queue today</div>
                <p>Appointments for today will appear here in real-time</p>
              </div>
            ) : (
              <div>
                {currentPatient && (
                  <div style={{ marginBottom: 24 }}>
                    <p style={{ fontSize: 12, fontWeight: 700, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--accent-cyan)', marginBottom: 10 }}>
                      Currently Seeing
                    </p>
                    <QueueCard
                      entry={currentPatient}
                      position={currentPatient.queueNumber}
                      isCurrent={true}
                      onStatusChange={handleStatusChange}
                    />
                  </div>
                )}

                {waitingPatients.length > 0 && (
                  <div>
                    <p style={{ fontSize: 12, fontWeight: 700, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 10 }}>
                      Waiting ({waitingPatients.length})
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {waitingPatients.map((entry) => (
                        <QueueCard
                          key={entry._id}
                          entry={entry}
                          position={entry.queueNumber}
                          isCurrent={false}
                          onStatusChange={handleStatusChange}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ── APPOINTMENTS TAB ── */}
        {activeTab === 'appointments' && (
          <div className="fade-in">
            {apptLoading ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '60px 0' }}>
                <div className="spinner spinner-lg" />
              </div>
            ) : appointments.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">📅</div>
                <div className="empty-state-title">No appointments yet</div>
                <p>Appointments booked by patients will appear here</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 40 }}>
                {appointments.map((apt) => (
                  <AppointmentCard
                    key={apt._id}
                    appointment={apt}
                    showDoctor={false}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── PROFILE TAB ── */}
        {activeTab === 'profile' && (
          <div className="fade-in">
            {!doctorProfile && !editing ? (
              <div className="card" style={{ maxWidth: 600, textAlign: 'center', padding: '40px' }}>
                <div style={{ fontSize: 48, marginBottom: 16 }}>👨‍⚕️</div>
                <h2 style={{ marginBottom: 8 }}>Set Up Your Doctor Profile</h2>
                <p style={{ color: 'var(--text-secondary)', marginBottom: 24 }}>
                  Create your profile so patients can find and book appointments with you.
                </p>
                <button onClick={() => setEditing(true)} className="btn btn-primary">
                  Create Profile
                </button>
              </div>
            ) : (editing || !doctorProfile) ? (
              <div className="card" style={{ maxWidth: 600 }}>
                <h2 style={{ marginBottom: 24, fontSize: 18, fontWeight: 700 }}>
                  {doctorProfile ? 'Edit Profile' : 'Create Doctor Profile'}
                </h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {[
                    { key: 'specialization', label: 'Specialization', placeholder: 'e.g. Cardiology' },
                    { key: 'experience', label: 'Years of Experience', placeholder: 'e.g. 8', type: 'number' },
                    { key: 'consultationFee', label: 'Consultation Fee (₹)', placeholder: 'e.g. 500', type: 'number' },
                    { key: 'hospital', label: 'Hospital / Clinic', placeholder: 'e.g. Apollo Hospital' },
                    { key: 'location', label: 'Location / City', placeholder: 'e.g. Mumbai' },
                  ].map(({ key, label, placeholder, type }) => (
                    <div className="form-group" key={key}>
                      <label className="form-label">{label}</label>
                      <input
                        type={type || 'text'}
                        className="form-input"
                        placeholder={placeholder}
                        value={profileForm[key] || ''}
                        onChange={(e) => setProfileForm((f) => ({ ...f, [key]: e.target.value }))}
                      />
                    </div>
                  ))}
                  <div className="form-group">
                    <label className="form-label">Bio</label>
                    <textarea
                      className="form-input"
                      rows={3}
                      placeholder="Brief description about yourself..."
                      value={profileForm.bio || ''}
                      onChange={(e) => setProfileForm((f) => ({ ...f, bio: e.target.value }))}
                    />
                  </div>

                  {/* Availability Editor */}
                  <div style={{ marginTop: 12 }}>
                    <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12, borderBottom: '1px solid var(--border)', paddingBottom: 8 }}>
                      🕒 Availability & Working Hours
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {profileForm.availability?.map((slot, index) => (
                        <div key={slot.day} style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'var(--bg-secondary)', padding: '10px 14px', borderRadius: 8, border: '1px solid var(--border)' }}>
                          <label style={{ width: 90, display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                            <input
                              type="checkbox"
                              checked={slot.isAvailable}
                              onChange={(e) => {
                                const newAvail = [...profileForm.availability]
                                newAvail[index].isAvailable = e.target.checked
                                setProfileForm((f) => ({ ...f, availability: newAvail }))
                              }}
                            />
                            {slot.day.slice(0, 3)}
                          </label>
                          {slot.isAvailable ? (
                            <>
                              <input
                                type="time"
                                className="form-input"
                                style={{ padding: '6px 10px', height: 'auto', fontSize: 13, flex: 1 }}
                                value={slot.startTime}
                                onChange={(e) => {
                                  const newAvail = [...profileForm.availability]
                                  newAvail[index].startTime = e.target.value
                                  setProfileForm((f) => ({ ...f, availability: newAvail }))
                                }}
                              />
                              <span style={{ color: 'var(--text-muted)' }}>to</span>
                              <input
                                type="time"
                                className="form-input"
                                style={{ padding: '6px 10px', height: 'auto', fontSize: 13, flex: 1 }}
                                value={slot.endTime}
                                onChange={(e) => {
                                  const newAvail = [...profileForm.availability]
                                  newAvail[index].endTime = e.target.value
                                  setProfileForm((f) => ({ ...f, availability: newAvail }))
                                }}
                              />
                              <div style={{ display: 'flex', alignItems: 'center', gap: 4, width: 90 }}>
                                <input
                                  type="number"
                                  className="form-input"
                                  style={{ padding: '6px 10px', height: 'auto', fontSize: 13, width: '100%' }}
                                  value={slot.slotDuration}
                                  onChange={(e) => {
                                    const newAvail = [...profileForm.availability]
                                    newAvail[index].slotDuration = Number(e.target.value)
                                    setProfileForm((f) => ({ ...f, availability: newAvail }))
                                  }}
                                />
                                <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>min</span>
                              </div>
                            </>
                          ) : (
                            <span style={{ fontSize: 13, color: 'var(--text-muted)', flex: 1, paddingLeft: 10 }}>Not Available</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
                    <button onClick={handleProfileSave} className="btn btn-primary" disabled={saving}>
                      {saving ? <><span className="spinner" /> Saving...</> : 'Save Profile'}
                    </button>
                    {doctorProfile && (
                      <button onClick={() => setEditing(false)} className="btn btn-secondary">
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="card" style={{ maxWidth: 600 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
                  <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                    <div className="avatar avatar-lg">{user?.name?.split(' ').map((n) => n[0]).join('').slice(0, 2)}</div>
                    <div>
                      <h2 style={{ fontSize: 18, fontWeight: 800 }}>Dr. {user?.name}</h2>
                      <p style={{ color: 'var(--accent-cyan)', fontWeight: 600 }}>{doctorProfile.specialization}</p>
                    </div>
                  </div>
                  <button onClick={() => setEditing(true)} className="btn btn-secondary btn-sm">Edit</button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  {[
                    { label: 'Experience', value: `${doctorProfile.experience} years` },
                    { label: 'Consultation Fee', value: `₹${doctorProfile.consultationFee}` },
                    { label: 'Hospital', value: doctorProfile.hospital || '—' },
                    { label: 'Location', value: doctorProfile.location || '—' },
                    { label: 'Rating', value: `${doctorProfile.rating?.toFixed(1)} ★ (${doctorProfile.totalRatings} reviews)` },
                  ].map(({ label, value }) => (
                    <div key={label} style={{ background: 'var(--bg-secondary)', borderRadius: 10, padding: '12px 16px', border: '1px solid var(--border)' }}>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>{label}</div>
                      <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{value}</div>
                    </div>
                  ))}
                </div>
                {doctorProfile.bio && (
                  <p style={{ marginTop: 16, color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.6 }}>
                    {doctorProfile.bio}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default DoctorDashboard

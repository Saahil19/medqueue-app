import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { format, addDays, isSameDay } from 'date-fns'
import toast from 'react-hot-toast'
import API from '../api/axios'
import { useAuth } from '../context/AuthContext'

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

// Generate time slots from a range
const generateSlots = (startTime, endTime, durationMin) => {
  const slots = []
  const [sh, sm] = startTime.split(':').map(Number)
  const [eh, em] = endTime.split(':').map(Number)
  let cur = sh * 60 + sm
  const end = eh * 60 + em
  while (cur + durationMin <= end) {
    const startH = Math.floor(cur / 60).toString().padStart(2, '0')
    const startM = (cur % 60).toString().padStart(2, '0')
    const endMin = cur + durationMin
    const endH = Math.floor(endMin / 60).toString().padStart(2, '0')
    const endM = (endMin % 60).toString().padStart(2, '0')
    slots.push({ start: `${startH}:${startM}`, end: `${endH}:${endM}` })
    cur += durationMin
  }
  return slots
}

// Get next 14 days that the doctor is available on
const getAvailableDates = (availability) => {
  const dates = []
  for (let i = 0; i < 14; i++) {
    const d = addDays(new Date(), i)
    const dayName = DAYS[d.getDay()]
    if (availability?.some((a) => a.day === dayName && a.isAvailable)) {
      dates.push(d)
    }
  }
  return dates.slice(0, 10)
}

const BookAppointment = () => {
  const { doctorId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()

  const [doctor, setDoctor] = useState(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  const [selectedDate, setSelectedDate] = useState(null)
  const [selectedSlot, setSelectedSlot] = useState(null)
  const [symptoms, setSymptoms] = useState('')
  const [type, setType] = useState('in-person')
  const [bookedSlots, setBookedSlots] = useState([])

  useEffect(() => {
    const fetchDoctor = async () => {
      try {
        const { data } = await API.get(`/doctors/${doctorId}`)
        setDoctor(data.doctor)
      } catch {
        toast.error('Doctor not found')
        navigate('/doctors')
      } finally {
        setLoading(false)
      }
    }
    fetchDoctor()
  }, [doctorId])

  // Fetch already-booked slots for selected date
  useEffect(() => {
    if (!selectedDate) return
    const fetchBooked = async () => {
      try {
        const { data } = await API.get(`/appointments/doctor-appointments?date=${selectedDate.toISOString()}&doctorId=${doctorId}`)
        const booked = data.appointments?.map((a) => a.timeSlot?.start) || []
        setBookedSlots(booked)
        setSelectedSlot(null)
      } catch {
        setBookedSlots([])
      }
    }
    fetchBooked()
  }, [selectedDate])

  const getSlots = () => {
    if (!selectedDate || !doctor?.availability) return []
    const dayName = DAYS[selectedDate.getDay()]
    const slot = doctor.availability.find((a) => a.day === dayName && a.isAvailable)
    if (!slot) return []
    return generateSlots(slot.startTime, slot.endTime, slot.slotDuration)
  }

  const handleBook = async () => {
    if (!user) {
      toast.error('Please sign in to book an appointment')
      navigate('/login')
      return
    }
    if (!selectedDate || !selectedSlot) {
      toast.error('Please select a date and time slot')
      return
    }

    setSubmitting(true)
    try {
      const { data } = await API.post('/appointments', {
        doctorId,
        appointmentDate: selectedDate.toISOString(),
        timeSlot: selectedSlot,
        type,
        symptoms,
      })
      toast.success(`Appointment booked! Token: ${data.appointment.queueNumber}`)
      navigate('/my-appointments')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Booking failed')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="page" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="spinner spinner-lg" />
      </div>
    )
  }

  const availableDates = getAvailableDates(doctor?.availability)
  const slots = getSlots()
  const initials = doctor?.user?.name?.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)

  return (
    <div className="page">
      <div className="container" style={{ maxWidth: 860, padding: '40px 24px' }}>
        <div className="fade-in">
          {/* Doctor summary */}
          <div className="card" style={styles.doctorCard}>
            <div className="avatar avatar-lg">{initials}</div>
            <div style={{ flex: 1 }}>
              <h2 style={styles.doctorName}>Dr. {doctor?.user?.name}</h2>
              <p style={{ color: 'var(--accent-cyan)', fontSize: 14, fontWeight: 600 }}>{doctor?.specialization}</p>
              <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 2 }}>
                🏥 {doctor?.hospital} · {doctor?.experience} years experience
              </p>
            </div>
            <div style={styles.feeBox}>
              <span style={styles.feeAmount}>₹{doctor?.consultationFee}</span>
              <span style={styles.feeLabel}>Consultation Fee</span>
            </div>
          </div>

          {/* Step 1: Appointment type */}
          <div style={styles.section}>
            <h3 style={styles.sectionTitle}>
              <span style={styles.stepNum}>1</span>
              Appointment Type
            </h3>
            <div style={styles.typeGrid}>
              {[
                { value: 'in-person', icon: '🏥', label: 'In-Person', desc: 'Visit the clinic' },
                { value: 'telemedicine', icon: '💻', label: 'Telemedicine', desc: 'Video consultation' },
              ].map((t) => (
                <button
                  key={t.value}
                  onClick={() => setType(t.value)}
                  style={{
                    ...styles.typeBtn,
                    ...(type === t.value ? styles.typeBtnActive : {}),
                  }}
                >
                  <span style={{ fontSize: 24 }}>{t.icon}</span>
                  <span style={{ fontWeight: 600 }}>{t.label}</span>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t.desc}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Step 2: Date */}
          <div style={styles.section}>
            <h3 style={styles.sectionTitle}>
              <span style={styles.stepNum}>2</span>
              Select Date
            </h3>
            {availableDates.length === 0 ? (
              <div className="alert alert-warning">No available dates in the next 2 weeks</div>
            ) : (
              <div style={styles.datesRow}>
                {availableDates.map((date) => (
                  <button
                    key={date.toISOString()}
                    onClick={() => setSelectedDate(date)}
                    style={{
                      ...styles.dateBtn,
                      ...(selectedDate && isSameDay(date, selectedDate) ? styles.dateBtnActive : {}),
                    }}
                  >
                    <span style={styles.dateDayName}>{format(date, 'EEE')}</span>
                    <span style={styles.dateNum}>{format(date, 'd')}</span>
                    <span style={styles.dateMonth}>{format(date, 'MMM')}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Step 3: Time slot */}
          {selectedDate && (
            <div style={styles.section} className="fade-in">
              <h3 style={styles.sectionTitle}>
                <span style={styles.stepNum}>3</span>
                Select Time — {format(selectedDate, 'EEEE, MMMM d')}
              </h3>
              {slots.length === 0 ? (
                <div className="alert alert-warning">No slots available for this day</div>
              ) : (
                <div style={styles.slotsGrid}>
                  {slots.map((slot) => {
                    const isBooked = bookedSlots.includes(slot.start)
                    const isSelected = selectedSlot?.start === slot.start
                    return (
                      <button
                        key={slot.start}
                        onClick={() => !isBooked && setSelectedSlot(slot)}
                        disabled={isBooked}
                        style={{
                          ...styles.slotBtn,
                          ...(isBooked ? styles.slotBtnBooked : {}),
                          ...(isSelected ? styles.slotBtnSelected : {}),
                        }}
                      >
                        <span style={{ fontWeight: 600, fontSize: 14 }}>{slot.start}</span>
                        <span style={{ fontSize: 11, color: isBooked ? 'var(--text-muted)' : 'var(--text-secondary)' }}>
                          {isBooked ? 'Booked' : `– ${slot.end}`}
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )}

          {/* Step 4: Symptoms */}
          {selectedSlot && (
            <div style={styles.section} className="fade-in">
              <h3 style={styles.sectionTitle}>
                <span style={styles.stepNum}>4</span>
                Describe Symptoms <span style={{ fontSize: 13, fontWeight: 400, color: 'var(--text-muted)' }}>(optional)</span>
              </h3>
              <textarea
                className="form-input"
                rows={3}
                placeholder="Brief description of your symptoms or reason for visit..."
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                style={{ resize: 'vertical' }}
              />
            </div>
          )}

          {/* Booking summary + confirm */}
          {selectedDate && selectedSlot && (
            <div className="card fade-in" style={styles.summary}>
              <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Booking Summary</h3>
              <div style={styles.summaryGrid}>
                <div><span style={styles.sumLabel}>Doctor</span><span style={styles.sumVal}>Dr. {doctor?.user?.name}</span></div>
                <div><span style={styles.sumLabel}>Date</span><span style={styles.sumVal}>{format(selectedDate, 'EEE, MMM d yyyy')}</span></div>
                <div><span style={styles.sumLabel}>Time</span><span style={styles.sumVal}>{selectedSlot.start} – {selectedSlot.end}</span></div>
                <div><span style={styles.sumLabel}>Type</span><span style={styles.sumVal}>{type === 'in-person' ? '🏥 In-Person' : '💻 Telemedicine'}</span></div>
                <div><span style={styles.sumLabel}>Fee</span><span style={{ ...styles.sumVal, color: 'var(--accent-cyan)', fontWeight: 700 }}>₹{doctor?.consultationFee}</span></div>
              </div>
              <div className="alert alert-info" style={{ marginTop: 16, marginBottom: 16 }}>
                ℹ️ A queue token will be assigned and a confirmation email sent after booking.
              </div>
              <button
                onClick={handleBook}
                className="btn btn-primary btn-lg btn-full"
                disabled={submitting}
              >
                {submitting ? <><span className="spinner" /> Booking...</> : '✅ Confirm Appointment'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

const styles = {
  doctorCard: {
    display: 'flex',
    alignItems: 'center',
    gap: 16,
    marginBottom: 32,
    flexWrap: 'wrap',
  },
  doctorName: {
    fontSize: 20,
    fontWeight: 800,
  },
  feeBox: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-end',
    marginLeft: 'auto',
  },
  feeAmount: {
    fontSize: 26,
    fontWeight: 800,
    color: 'var(--accent-cyan)',
  },
  feeLabel: {
    fontSize: 12,
    color: 'var(--text-muted)',
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 700,
    marginBottom: 16,
    display: 'flex',
    alignItems: 'center',
    gap: 10,
  },
  stepNum: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 28, height: 28,
    borderRadius: '50%',
    background: 'var(--accent-cyan)',
    color: '#000',
    fontSize: 13,
    fontWeight: 700,
    flexShrink: 0,
  },
  typeGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: 12,
  },
  typeBtn: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: '20px 16px',
    background: 'var(--bg-card)',
    border: '2px solid var(--border)',
    borderRadius: 'var(--radius-md)',
    cursor: 'pointer',
    color: 'var(--text-primary)',
    transition: 'all 0.2s',
  },
  typeBtnActive: {
    borderColor: 'var(--accent-cyan)',
    background: 'rgba(0,212,255,0.08)',
  },
  datesRow: {
    display: 'flex',
    gap: 10,
    flexWrap: 'wrap',
  },
  dateBtn: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '12px 16px',
    background: 'var(--bg-card)',
    border: '2px solid var(--border)',
    borderRadius: 'var(--radius-md)',
    cursor: 'pointer',
    color: 'var(--text-primary)',
    minWidth: 70,
    transition: 'all 0.2s',
  },
  dateBtnActive: {
    borderColor: 'var(--accent-cyan)',
    background: 'rgba(0,212,255,0.1)',
  },
  dateDayName: {
    fontSize: 11,
    fontWeight: 600,
    color: 'var(--text-muted)',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  dateNum: {
    fontSize: 22,
    fontWeight: 800,
    lineHeight: 1.2,
  },
  dateMonth: {
    fontSize: 11,
    color: 'var(--text-secondary)',
  },
  slotsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))',
    gap: 10,
  },
  slotBtn: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: '12px 8px',
    background: 'var(--bg-card)',
    border: '2px solid var(--border)',
    borderRadius: 'var(--radius-md)',
    cursor: 'pointer',
    color: 'var(--text-primary)',
    transition: 'all 0.2s',
  },
  slotBtnBooked: {
    opacity: 0.35,
    cursor: 'not-allowed',
    background: 'var(--bg-secondary)',
  },
  slotBtnSelected: {
    borderColor: 'var(--accent-cyan)',
    background: 'rgba(0,212,255,0.1)',
  },
  summary: {
    background: 'rgba(0,212,255,0.03)',
    border: '1px solid rgba(0,212,255,0.2)',
  },
  summaryGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
    gap: 14,
  },
  sumLabel: {
    display: 'block',
    fontSize: 11,
    color: 'var(--text-muted)',
    fontWeight: 500,
    marginBottom: 3,
  },
  sumVal: {
    display: 'block',
    fontSize: 14,
    fontWeight: 600,
    color: 'var(--text-primary)',
  },
}

export default BookAppointment
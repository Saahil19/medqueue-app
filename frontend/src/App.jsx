import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Navbar from './components/Navbar'

import Home from './pages/Home'
import Login from './pages/Login'
import Register from './pages/Register'
import Doctors from './pages/Doctors'
import BookAppointment from './pages/BookAppointment'
import PatientDashboard from './pages/PatientDashboard'
import DoctorDashboard from './pages/DoctorDashboard'
import QueueStatus from './pages/QueueStatus'
import VideoCall from './pages/VideoCall'
import SymptomChecker from './components/SymptomChecker'

function App() {
  return (
    <AuthProvider>
      <Navbar />
      <Routes>
        {/* Public */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/doctors" element={<Doctors />} />

        {/* Patient-only */}
        <Route
          path="/book/:doctorId"
          element={
            <ProtectedRoute roles={['patient']}>
              <BookAppointment />
            </ProtectedRoute>
          }
        />
        <Route
          path="/my-appointments"
          element={
            <ProtectedRoute roles={['patient']}>
              <PatientDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/queue-status/:appointmentId"
          element={
            <ProtectedRoute roles={['patient']}>
              <QueueStatus />
            </ProtectedRoute>
          }
        />

        {/* Doctor-only */}
        <Route
          path="/doctor-dashboard"
          element={
            <ProtectedRoute roles={['doctor']}>
              <DoctorDashboard />
            </ProtectedRoute>
          }
        />

        {/* Video Call (Shared by Doctor and Patient) */}
        <Route
          path="/call/:appointmentId"
          element={
            <ProtectedRoute roles={['doctor', 'patient']}>
              <VideoCall />
            </ProtectedRoute>
          }
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {/* Global AI Symptom Checker — visible on all pages */}
      <SymptomChecker />
    </AuthProvider>
  )
}

export default App
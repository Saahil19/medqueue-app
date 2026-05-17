import { useParams, useNavigate } from 'react-router-dom'
import { JitsiMeeting } from '@jitsi/react-sdk'
import { useAuth } from '../context/AuthContext'

const VideoCall = () => {
  const { appointmentId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()

  // Generate a completely unique room name based on the appointment ID
  const roomName = `MedQueue-Consult-${appointmentId}`

  return (
    <div style={{ height: '100vh', width: '100vw', background: '#000', position: 'fixed', top: 0, left: 0, zIndex: 9999 }}>
      {/* Jitsi Meeting automatically handles camera/mic permissions, layout, and WebRTC networking */}
      <JitsiMeeting
        roomName={roomName}
        configOverwrite={{
          startWithAudioMuted: false,
          startWithVideoMuted: false,
          disableModeratorIndicator: true,
          prejoinPageEnabled: false, // Skip the pre-join page to jump straight into the call
        }}
        interfaceConfigOverwrite={{
          DISABLE_JOIN_LEAVE_NOTIFICATIONS: true,
          SHOW_JITSI_WATERMARK: false,
        }}
        userInfo={{
          displayName: user?.role === 'doctor' ? `Dr. ${user?.name}` : user?.name || 'Patient',
          email: user?.email,
        }}
        onApiReady={(externalApi) => {
          // When the user hangs up the call, route them back to their respective dashboards
          externalApi.addListener('videoConferenceLeft', () => {
            navigate(user?.role === 'doctor' ? '/doctor-dashboard' : '/')
          })
        }}
        getIFrameRef={(iframeRef) => {
          iframeRef.style.height = '100%'
          iframeRef.style.width = '100%'
        }}
      />
    </div>
  )
}

export default VideoCall

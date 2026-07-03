`# MedQueue — Complete Architecture Deep-Dive (Interview Ready)

---

## 1. PROJECT OVERVIEW

**MedQueue** is a full-stack hospital queue and appointment management platform. It allows patients to:
- Get AI-powered symptom triage (which doctor to see)
- Browse and book appointments with real doctors
- Track their live queue position in real-time
- Have telemedicine video consultations

It allows doctors to:
- Manage their daily appointment queue
- Call next patients, update statuses
- Receive real-time notifications when new appointments are booked

---

## 2. HIGH-LEVEL TECH STACK

| Layer | Technology | Why |
|-------|------------|-----|
| Frontend | React + Vite | Fast SPA with hot module replacement |
| Styling | Vanilla CSS (design tokens) | Full control, no framework overhead |
| Backend | Node.js + Express.js | Non-blocking I/O, great for real-time apps |
| Database | MongoDB + Mongoose | Flexible schema for medical records |
| Auth | JWT (JSON Web Token) | Stateless, scalable authentication |
| Real-time | Socket.IO | WebSocket-based event system |
| Video Calls | Jitsi Meet (via @jitsi/react-sdk) | Free, open-source WebRTC infrastructure |
| Gen AI | Google Gemini 2.5 Flash | LLM for generating medical triage responses |
| RAG | Custom keyword-match retrieval | Grounds AI in medical knowledge |
| Email | Nodemailer (SMTP) | Appointment confirmations + queue alerts |
| DevOps | Docker + Docker Compose | Multi-service containerization |

---

## 3. FOLDER STRUCTURE

```
MedQueue/
├── backend/
│   ├── server.js              ← Express app + Socket.IO bootstrap
│   ├── config/db.js           ← MongoDB connection
│   ├── models/                ← Mongoose schemas
│   │   ├── User.js
│   │   ├── Doctor.js
│   │   ├── Appointment.js
│   │   └── Queue.js
│   ├── controllers/           ← Business logic
│   │   ├── authController.js
│   │   ├── doctorController.js
│   │   ├── appointmentController.js
│   │   ├── queueController.js
│   │   └── aiController.js    ← RAG + Gemini logic lives here
│   ├── routes/                ← Express route definitions
│   ├── middleware/
│   │   ├── authMiddleware.js  ← JWT protect + role authorize
│   │   └── errorMiddleware.js
│   ├── data/
│   │   └── medicalKnowledge.js  ← The RAG knowledge base corpus
│   └── utils/
│       ├── generateToken.js
│       └── sendEmail.js
│
└── frontend/
    └── src/
        ├── api/axios.js       ← Axios instance with JWT interceptor
        ├── context/AuthContext.jsx  ← Global auth state (React Context)
        ├── components/
        │   ├── SymptomChecker.jsx  ← AI chatbot UI
        │   ├── Navbar.jsx
        │   ├── ProtectedRoute.jsx
        │   ├── DoctorCard.jsx
        │   ├── AppointmentCard.jsx
        │   └── QueueCard.jsx
        └── pages/
            ├── Home.jsx
            ├── Login.jsx / Register.jsx
            ├── Doctors.jsx
            ├── BookAppointment.jsx
            ├── PatientDashboard.jsx
            ├── DoctorDashboard.jsx
            ├── QueueStatus.jsx     ← Real-time queue with Socket.IO
            └── VideoCall.jsx       ← Jitsi WebRTC video consultation
```

---

## 4. BACKEND ARCHITECTURE

### 4.1 Entry Point — server.js

This is where everything starts. Here's what it does:

1. **Express app** is created
2. `http.createServer(app)` wraps Express in a raw Node HTTP server — this is required because **Socket.IO needs the raw HTTP server**, not just the Express app
3. **Socket.IO** is attached to that server with CORS allowed from the frontend URL
4. **io is stored on the Express app** (`app.set('io', io)`) so any controller can grab it using `req.app.get('io')` — this is a clean pattern to avoid circular imports
5. **Middleware stack**: Helmet (security headers), CORS, Morgan (logging), JSON body parser
6. **Rate limiting**: 100 req/15min for all `/api/` routes, stricter 20 req/15min for `/api/auth/` to prevent brute-force
7. **Routes** are mounted: `/api/auth`, `/api/doctors`, `/api/appointments`, `/api/queue`, `/api/ai`

### 4.2 Socket.IO — Real-Time Communication

When a client connects:
```
Client connects → server assigns socket.id
Patient calls: socket.emit('join-patient-room', patientId)
→ Server: socket.join(`patient-${patientId}`)

Doctor calls: socket.emit('join-doctor-room', doctorId)
→ Server: socket.join(`doctor-${doctorId}`)
```

These are **named rooms**. When a server-side event happens (e.g., doctor calls next patient), the server targets only that patient's room:
```js
io.to(`patient-${patientId}`).emit('your-turn', { message: "It's your turn!" })
```

This is **targeted, not broadcast** — only the relevant patient gets notified.

**Events used:**
| Event | Direction | Trigger |
|-------|-----------|---------|
| `join-patient-room` | Client → Server | Patient opens QueueStatus page |
| `join-doctor-room` | Client → Server | Doctor opens DoctorDashboard |
| `new-appointment` | Server → Doctor | Patient books an appointment |
| `your-turn` | Server → Patient | Doctor clicks "Call Next Patient" |
| `queue-update` | Server → Doctor | Queue changes |
| `appointment-update` | Server → Patient | Doctor updates appointment status |

### 4.3 MongoDB Data Models

#### User
```
name, email, password (bcrypt hashed), role (patient/doctor/admin),
phone, avatar, isActive, timestamps
```
- `password` field has `select: false` — won't be returned in queries by default (security)
- Two instance methods: `matchPassword(plain)` (bcrypt compare) and `getSignedJwtToken()` (creates JWT)
- Pre-save hook auto-hashes the password with bcrypt salt rounds = 10

#### Doctor (separate from User, linked by reference)
```
user: ObjectId → User    ← one-to-one relationship
specialization, experience, qualifications[], bio
consultationFee, hospital, location
availability[]: { day, isAvailable, startTime, endTime, slotDuration }
currentQueueCount, averageWaitTime
ratings[]: { patient, rating, review }
rating (avg), totalRatings
isAcceptingAppointments
```
- Linked to User via `user: ObjectId ref 'User'` — this is a **population reference**
- `calculateAverageRating()` instance method recomputes the average from the ratings array
- The reason Doctor is separate from User: not all users are doctors. This is a **role extension pattern** — keeps the User model clean while allowing doctor-specific data to scale independently

#### Appointment
```
patient: ObjectId → User
doctor: ObjectId → Doctor
appointmentDate, timeSlot: { start, end }
type: 'in-person' | 'telemedicine'
symptoms, status, queueNumber, estimatedWaitTime
amount (fee at booking time), notes
cancelledBy, cancelReason
meetingLink (for telemedicine)
```
- **Compound indexes**: `{ doctor, appointmentDate, status }` and `{ patient, appointmentDate }` — ensures fast queue queries
- Status lifecycle: `pending → confirmed → in-queue → in-progress → completed`

### 4.4 Authentication System (JWT)

**Registration/Login flow:**
```
POST /api/auth/register or /api/auth/login
→ authController validates credentials
→ bcrypt compares password
→ JWT signed with JWT_SECRET (expires in 30d)
→ Token returned to frontend
```

**Protecting routes:**
```
Request → authMiddleware.protect()
  → reads Authorization: Bearer <token> header
  → jwt.verify(token, JWT_SECRET) → decodes { id }
  → User.findById(id) → req.user = user
  → next()
```

**Role-based access:**
```
authMiddleware.authorize('patient')
  → checks req.user.role === 'patient'
  → 403 if not authorized
```

Example route:
```js
router.post('/', protect, authorize('patient'), bookAppointment)
//    ↑ public  ↑ must be logged in  ↑ must be patient
```

### 4.5 Appointment Booking Flow (Full Trace)

```
1. Frontend: POST /api/appointments  { doctorId, appointmentDate, timeSlot, symptoms, type }
2. protect middleware → verifies JWT → attaches req.user
3. authorize('patient') → confirms role
4. appointmentController.bookAppointment():
   a. Validates doctorId exists and isAcceptingAppointments
   b. Checks for slot conflict on same date+time with active status
   c. Counts existing appointments that day → assigns queueNumber = count + 1
   d. Computes estimatedWaitTime = queueNumber * slotDuration
   e. Creates Appointment in MongoDB (status: 'confirmed')
   f. Populates patient + doctor fields
   g. Gets io from req.app.get('io')
   h. Emits 'new-appointment' to doctor's socket room
   i. Calls sendAppointmentConfirmation() (Nodemailer) — non-blocking (try/catch, won't fail request)
   j. Returns 201 with appointment object
```

### 4.6 Queue Management Flow

```
Doctor Dashboard → GET /api/queue/:doctorId
  → Returns today's appointments with status confirmed/in-queue/in-progress
  → Sorted by queueNumber ascending

Doctor clicks "Call Next Patient" → POST /api/queue/:doctorId/next
  → Marks current 'in-progress' appointment as 'completed'
  → Finds next appointment with status confirmed/in-queue (lowest queueNumber)
  → Sets it to 'in-progress'
  → Updates doctor.currentQueueCount
  → Emits 'your-turn' to that patient's socket room
  → Sends queue alert email to the NEXT-next patient (1 ahead)
  → Returns the appointment now in-progress

Patient on QueueStatus page:
  → Polling every 30s (setInterval) for queue position
  → Also listening on socket for 'your-turn' event → instant notification
```

---

## 5. GEN AI + RAG ARCHITECTURE

This is the most technically interesting part of MedQueue.

### 5.1 What is RAG?

**RAG = Retrieval-Augmented Generation**

Instead of relying purely on the LLM's training data (which can hallucinate), RAG:
1. **Retrieves** relevant documents from a curated knowledge base based on the query
2. **Injects** those documents into the LLM prompt as context
3. **Generates** a response grounded in that retrieved context

This makes the AI response factual, consistent, and domain-specific.

### 5.2 The Knowledge Base — `data/medicalKnowledge.js`

This is an **in-memory vector-style corpus** with 14 medical specialty entries. Each entry is a "chunk":

```js
{
  id: 'cardiology-1',
  specialization: 'Cardiology',
  keywords: ['chest pain', 'palpitations', 'heart attack', ...],
  triage: 'urgent',       // urgent | moderate | routine
  content: `
    Cardiology Triage Guidelines:
    - Chest pain with radiation to left arm: URGENT — possible MI...
    Recommended Specialist: Cardiologist
  `
}
```

**14 specialties covered:** Cardiology, Neurology, Ophthalmology, Orthopedics, Dermatology, Gastroenterology, Pulmonology, Endocrinology, Gynecology, ENT, Psychiatry, Urology, General Medicine, Pediatrics.

### 5.3 Retrieval Function — `retrieveRelevantContext(symptoms, topN=3)`

This is a **keyword-based retrieval** algorithm (not vector embeddings — no external vector DB needed):

```js
function retrieveRelevantContext(symptoms, topN = 3) {
  const lowerSymptoms = symptoms.toLowerCase();
  const words = lowerSymptoms.split(/\W+/).filter(w => w.length > 3);  // tokenize

  const scored = medicalKnowledge.map((entry) => {
    let score = 0;
    // 1. Exact phrase match (high priority: +5 per match)
    entry.keywords.forEach((kw) => {
      if (lowerSymptoms.includes(kw.toLowerCase())) score += 5;
    });
    // 2. Individual word overlap (secondary: +1 per word)
    words.forEach((word) => {
      entry.keywords.forEach((kw) => {
        if (kw.toLowerCase().includes(word)) score += 1;
      });
    });
    return { ...entry, score };
  });

  return scored
    .filter(e => e.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topN);
  // Fallback to General Medicine if nothing matched
}
```

**Example:** Patient types "I have chest pain and shortness of breath"
- `chest pain` → exact phrase match in cardiology-1 (+5) and pulmonology-1 (via "breathlessness")
- `shortness of breath` → exact match in cardiology-1 (+5) and pulmonology-1 (+5)
- **Result:** cardiology-1 and pulmonology-1 are top retrieved chunks

### 5.4 Full AI Request Flow — Step by Step

```
1. User types symptoms in SymptomChecker component
2. POST /api/ai/symptom-check  { symptoms, conversationHistory[] }

3. aiController.symptomCheck():

   STEP 1 — RAG Retrieval
   retrieveRelevantContext(symptoms, 3) → top 3 knowledge chunks
   ragContext = join all chunk .content fields
   recommendedSpecializations = unique specializations from chunks
   urgencyLevel = 'urgent' if any chunk.triage === 'urgent', else 'moderate'/'routine'

   STEP 2 — Ground in Real Doctors
   Doctor.find({ specialization: { $in: recommendedSpecializations } })
   → queries MongoDB for actual registered doctors with matching specialization
   → limit 3, only isAcceptingAppointments: true
   → builds doctorContext string: "Available Doctors: Dr. X (Cardiologist) at ABC Hospital — ₹500"

   STEP 3 — Build System Prompt
   systemPrompt = `You are MedBot... 
     RETRIEVED MEDICAL TRIAGE GUIDELINES (RAG Context):
     ${ragContext}          ← grounding context injected here
     ${doctorContext}       ← real doctors injected here
     Urgency Level: ${urgencyLevel}
     Recommended Specialists: ${recommendedSpecializations}`

   STEP 4 — Initialize Gemini with Chat History
   getGemini().getGenerativeModel({ model: 'gemini-2.5-flash', systemInstruction: systemPrompt })
   
   // History sanitization: Gemini requires history to start with a 'user' turn
   // Strip any leading 'assistant'/'model' messages from conversationHistory
   const validHistory = rawHistory.slice(firstUserIndex)
   model.startChat({ history: validHistory })

   STEP 5 — Generate Response
   chat.sendMessage(symptoms) → result.response.text()

   STEP 6 — Return structured response
   {
     success: true,
     response: aiText,
     metadata: {
       recommendedSpecializations,
       urgencyLevel,
       availableDoctors: [{ _id, name, specialization, hospital, consultationFee, rating }]
     }
   }
```

### 5.5 Why This RAG Design?

**Interview Answer:**
> "Instead of a pure LLM call which might hallucinate medical specializations or give vague advice, we first run a retrieval step against our curated triage knowledge base. The retrieved chunks act as guardrails — the LLM's system prompt explicitly contains the clinical guidelines for the matched conditions. Additionally, we query the actual MongoDB database for real available doctors and inject them into the prompt, so the AI can recommend Dr. XYZ who is actually on the platform rather than making up names. This grounds the LLM response in real-world data on two levels: medical protocols AND doctor availability."

---

## 6. VIDEO CALL — WEBRTC VIA JITSI

### 6.1 What is WebRTC?

**WebRTC (Web Real-Time Communication)** is a browser API that enables peer-to-peer audio/video/data transfer **directly between browsers** without a media server relay. However, WebRTC still needs:
- A **signaling server** to exchange connection metadata (offer/answer/ICE candidates)
- **STUN/TURN servers** to handle NAT traversal (getting through firewalls)

### 6.2 How Jitsi Implements WebRTC

MedQueue uses **Jitsi Meet** via the `@jitsi/react-sdk` package. Jitsi is:
- A complete, open-source video conferencing stack
- It handles all WebRTC complexity: signaling (XMPP/Prosody), STUN/TURN (Coturn), media mixing (JVB - Jitsi Videobridge), and recording
- MedQueue uses Jitsi's **public `meet.jit.si` servers** — no infrastructure needed

### 6.3 VideoCall.jsx — Full Flow

```jsx
// Route: /call/:appointmentId (protected, doctor or patient)
const roomName = `MedQueue-Consult-${appointmentId}`
// Each appointment gets a UNIQUE room name derived from its MongoDB ObjectId

<JitsiMeeting
  roomName={roomName}           // ← same room for doctor and patient
  userInfo={{ displayName: user.role === 'doctor' ? `Dr. ${user.name}` : user.name }}
  configOverwrite={{
    prejoinPageEnabled: false,  // skip lobby, straight to call
    startWithAudioMuted: false,
  }}
  onApiReady={(externalApi) => {
    // When either party hangs up:
    externalApi.addListener('videoConferenceLeft', () => {
      navigate(user.role === 'doctor' ? '/doctor-dashboard' : '/')
    })
  }}
/>
```

### 6.4 WebRTC Connection Sequence

```
Patient opens /call/abc123
→ Browser loads Jitsi iFrame
→ Jitsi iFrame connects to meet.jit.si XMPP server (signaling)
→ Generates SDP Offer (Session Description Protocol — describes media capabilities)
→ Sends to signaling server

Doctor opens /call/abc123 (same room name)
→ Same Jitsi flow
→ Receives SDP Offer from signaling server
→ Sends SDP Answer back

Both exchange ICE candidates (Interactive Connectivity Establishment)
→ Browser tries to find the best network path:
   1. Direct local network (LAN)
   2. STUN server (finds public IP/port)
   3. TURN server relay (if all else fails, through Jitsi's TURN server)

Peer-to-peer video/audio stream established
```

### 6.5 Why Jitsi Instead of Custom WebRTC?

**Interview Answer:**
> "Building WebRTC from scratch requires maintaining a signaling server, STUN/TURN servers, and handling all the codec negotiation. That's significant infrastructure cost. Jitsi Meet provides all of this as a managed service with a React SDK. For a healthcare MVP, we generate a unique room name per appointment using the appointment's MongoDB ObjectId as the suffix — this guarantees no two appointments ever join the same room. The Jitsi iFrame handles all camera/microphone permissions, network traversal, and reconnection logic internally."

---

## 7. FRONTEND ARCHITECTURE

### 7.1 State Management

MedQueue uses **React Context API** (not Redux) for global auth state:

```jsx
// AuthContext.jsx
const AuthContext = createContext(null)

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  // ...login, logout, register, updateUser functions
  // Token + user stored in localStorage for session persistence
}

// Any component can access auth state via:
const { user, login, logout } = useAuth()
```

**Session persistence:** On app mount, `useEffect` checks `localStorage` for existing token/user and restores them. On logout, both are cleared.

### 7.2 Axios Interceptors — Automatic JWT Injection

```js
// api/axios.js
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Auto-handle 401 (expired token)
API.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401 && !isAuthRoute) {
      localStorage.clear()
      window.location.href = '/login'  // Force logout
    }
    return Promise.reject(error)
  }
)
```

Every API call automatically gets the JWT header. Expired token → auto-redirect to login.

### 7.3 Protected Routes

```jsx
// ProtectedRoute.jsx
<ProtectedRoute roles={['patient']}>
  <BookAppointment />
</ProtectedRoute>

// Inside: checks user.role ∈ roles, redirects to /login if not authenticated
```

### 7.4 Page Map

| Route | Component | Access | Purpose |
|-------|-----------|--------|---------|
| `/` | Home | Public | Landing page |
| `/doctors` | Doctors | Public | Browse all doctors |
| `/book/:doctorId` | BookAppointment | Patient | Date + slot picker, booking |
| `/my-appointments` | PatientDashboard | Patient | View all appointments |
| `/queue-status/:appointmentId` | QueueStatus | Patient | Live queue position |
| `/doctor-dashboard` | DoctorDashboard | Doctor | Today's queue management |
| `/call/:appointmentId` | VideoCall | Doctor+Patient | Jitsi video consultation |

### 7.5 SymptomChecker Component

This is a **globally rendered chatbot** — it appears on every page (mounted in App.jsx outside Routes). It's a floating widget that:
1. Sends user messages to `POST /api/ai/symptom-check`
2. Maintains local `conversationHistory[]` state
3. Passes history with each request → enables multi-turn conversation
4. Displays `metadata.availableDoctors` as clickable cards linking to `/book/:doctorId`

---

## 8. REQUEST LIFECYCLE — END TO END EXAMPLE

**Scenario: Patient types "I have chest pain" in the symptom checker**

```
[Browser - SymptomChecker.jsx]
  User types "I have chest pain"
  → API.post('/ai/symptom-check', { symptoms: "I have chest pain", conversationHistory: [] })

[Axios interceptor]
  → Attaches: Authorization: Bearer eyJhbGci...

[Express server.js]
  → Rate limiter: checks request count (100/15min)
  → Routes to: app.use('/api/ai', aiRoutes)

[aiRoutes.js]
  → POST /symptom-check → aiController.symptomCheck

[authMiddleware] (this route is PUBLIC, no auth middleware)

[aiController.symptomCheck]
  STEP 1: retrieveRelevantContext("I have chest pain", 3)
    → "chest pain" exact match in cardiology-1 → score += 5
    → "chest" word match in several → partial scores
    → Returns: [cardiology-1 (score:10), pulmonology-1 (score:3), ...]
  
  STEP 2: Doctor.find({ specialization: /Cardiology/i, isAcceptingAppointments: true })
    → MongoDB query → returns Dr. Sharma (Cardiologist, ₹500, Apollo Hospital)
  
  STEP 3: Build systemPrompt with RAG context + doctor data + urgency level
  
  STEP 4: getGemini().getGenerativeModel({ model: 'gemini-2.5-flash', systemInstruction })
           model.startChat({ history: [] })
  
  STEP 5: chat.sendMessage("I have chest pain")
           → Google Gemini API call (external HTTP)
           → response: "⚠️ Chest pain can be serious... Recommended: Cardiologist... Dr. Sharma is available..."
  
  STEP 6: res.json({ success: true, response: aiText, metadata: { ... } })

[Frontend receives response]
  → Renders AI message in chat
  → Shows Dr. Sharma card with "Book Appointment" button → /book/:doctorId
```

---

## 9. EMAIL NOTIFICATION SYSTEM

Uses **Nodemailer** with SMTP (configurable for Gmail, SendGrid, etc.):

**Trigger 1: Appointment Confirmed**
- Fired in `appointmentController.bookAppointment()` after DB save
- Sends HTML email with: patient name, doctor name, date, time, queue token number
- **Non-blocking**: wrapped in try/catch — email failure won't fail the API response

**Trigger 2: Queue Alert**
- Fired in `queueController.callNextPatient()` when doctor calls next patient
- The patient who is NOW next-next (1 ahead) gets notified: "Get ready, 1 patient ahead of you"
- Nudges patients to be present, reducing no-shows

---

## 10. DOCKER INFRASTRUCTURE

```yaml
# docker-compose.yml — 4 services in a private bridge network:

mongodb:        ← MongoDB 7.0, data persisted in named volume
mongo-express:  ← Web GUI for MongoDB at localhost:8081
backend:        ← Node.js app at port 5000, depends_on: mongodb
frontend:       ← Vite dev server at port 5173, depends_on: backend
```

All services communicate on the `medqueue-net` bridge network. Backend connects to MongoDB via `mongodb://mongodb:27017/medqueue` (using service name as hostname, not localhost).

---

## 11. SECURITY MEASURES

| Measure | Implementation |
|---------|----------------|
| Password hashing | bcrypt with salt rounds = 10 (pre-save hook) |
| JWT | Signed with secret, 30-day expiry, verified on every protected request |
| HTTP security headers | `helmet` middleware (XSS, clickjacking, HSTS etc.) |
| Rate limiting | 100 req/15min global, 20 req/15min for auth endpoints |
| CORS | Only frontend URL allowed (not wildcard) |
| Role-based access | `authorize()` middleware checks `req.user.role` |
| Password not returned | `select: false` on password field in User schema |
| Input validation | `validator` library for email, length checks on all schemas |

---

## 12. KEY INTERVIEW TALKING POINTS

### "Tell me about the architecture"
> "MedQueue is a MERN-stack application — MongoDB, Express, React, Node. The backend is a RESTful API with 5 route groups. We layered Socket.IO on top of the HTTP server for real-time communication. The AI layer uses Google Gemini 2.5 Flash with a custom RAG system built around a medical triage knowledge base. Video calls use Jitsi Meet's WebRTC infrastructure embedded via their React SDK."

### "How does your RAG work?"
> "We have 14 medical specialty entries, each with keywords, triage severity, and clinical guidelines. When a patient describes symptoms, we score each entry by exact phrase match (5 points) and word-level overlap (1 point). The top 3 chunks by score get injected into the Gemini system prompt as context. We also query MongoDB for real doctors matching those specializations and inject them too. So the AI response is grounded in both clinical protocols and actual platform data."

### "How does real-time work?"
> "Socket.IO over WebSockets. When a patient opens the queue status page, their browser emits a 'join-patient-room' event with their user ID. The server puts that socket into a named room. When the doctor clicks 'Call Next', the server emits 'your-turn' targeted to only that patient's room. The patient sees an instant notification without polling — though we also have a 30-second interval poll as a fallback."

### "How does video calling work?"
> "We use Jitsi Meet's React SDK. Each appointment gets a unique room name derived from the appointment's MongoDB ObjectId. Both the doctor and patient navigate to `/call/:appointmentId`, and since the room name is the same, Jitsi's signaling server connects them. Jitsi handles all the WebRTC complexity — SDP negotiation, ICE candidates, STUN/TURN traversal. We just configure the display name based on the user's role."

### "How is auth implemented?"
> "JWT-based stateless auth. On login, we return a signed token that the frontend stores in localStorage. An Axios request interceptor automatically attaches it as a Bearer token to every API call. On the backend, the `protect` middleware verifies the token using jsonwebtoken.verify(), looks up the user in MongoDB, and attaches them to req.user. Then `authorize('patient')` checks the role. If the token is expired, the response interceptor on the frontend clears localStorage and redirects to login."

---

*Generated from actual codebase — MedQueue, June 2026*

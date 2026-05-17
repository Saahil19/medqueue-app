# MedQueue — Implementation Guide

> Smart Hospital Queue Management System — MERN Stack + Socket.IO

---

## 📁 Final Project Structure

```
medqueue/
├── backend/
│   ├── config/
│   │   └── db.js                    ← MongoDB connection
│   ├── controllers/
│   │   ├── authController.js        ← Register, Login, Profile
│   │   ├── appointmentController.js ← Book, List, Status, Cancel
│   │   ├── doctorController.js      ← CRUD, Search, Ratings
│   │   └── queueController.js       ← Live Queue, Call Next, Stats
│   ├── middleware/
│   │   ├── authMiddleware.js        ← JWT protect + role authorize
│   │   └── errorMiddleware.js       ← notFound + errorHandler
│   ├── models/
│   │   ├── User.js                  ← Users (patient/doctor/admin)
│   │   ├── Doctor.js                ← Doctor profiles + availability
│   │   ├── Appointment.js           ← Appointments + queue numbers
│   │   └── Queue.js                 ← Daily queue tracking
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── appointmentRoutes.js
│   │   ├── doctorRoutes.js
│   │   └── queueRoutes.js
│   ├── utils/
│   │   ├── generateToken.js         ← JWT token generation
│   │   └── sendEmail.js             ← Nodemailer email utilities
│   ├── .env                         ← Your actual config (gitignored)
│   ├── .env.example                 ← Template for config
│   ├── package.json
│   └── server.js                    ← Express + Socket.IO entry point
│
├── frontend/
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── api/
│   │   │   └── axios.js             ← Axios instance + auth interceptors
│   │   ├── components/
│   │   │   ├── Navbar.jsx           ← Top navigation with user menu
│   │   │   ├── QueueCard.jsx        ← Patient row in doctor's queue
│   │   │   ├── AppointmentCard.jsx  ← Appointment summary card
│   │   │   ├── DoctorCard.jsx       ← Doctor listing card
│   │   │   └── ProtectedRoute.jsx   ← Role-based route guard
│   │   ├── context/
│   │   │   └── AuthContext.jsx      ← Auth state, login, logout
│   │   ├── pages/
│   │   │   ├── Home.jsx             ← Landing page
│   │   │   ├── Login.jsx            ← Login form
│   │   │   ├── Register.jsx         ← Registration (patient/doctor)
│   │   │   ├── Doctors.jsx          ← Doctor listing + filters
│   │   │   ├── BookAppointment.jsx  ← Step-by-step booking
│   │   │   ├── PatientDashboard.jsx ← Patient's appointments
│   │   │   ├── DoctorDashboard.jsx  ← Live queue + profile mgmt
│   │   │   └── QueueStatus.jsx      ← Real-time queue position
│   │   ├── App.jsx                  ← Routes
│   │   ├── main.jsx                 ← React entry
│   │   └── index.css                ← Design system (dark theme)
│   ├── index.html                   ← Root HTML (Vite root)
│   ├── .env                         ← Your actual config
│   ├── .env.example                 ← Template
│   ├── package.json
│   └── vite.config.js
│
├── IMPLEMENTATION.md                ← This file
└── docker-compose.yml               ← MongoDB + Backend + Frontend
```

---

## 🔑 API Keys & Setup Required

### 1. MongoDB (REQUIRED)
**Option A — Local (already configured)**
- Install: https://www.mongodb.com/try/download/community
- Already set in `.env`: `MONGO_URI=mongodb://localhost:27017/medqueue`
- **View DB**: Install MongoDB Compass → connect to `mongodb://localhost:27017`

**Option B — Cloud Atlas (free)**
1. Sign up at https://cloud.mongodb.com
2. Create free M0 cluster
3. Get connection string → update `MONGO_URI` in `backend/.env`
4. View your DB right in the Atlas UI

### 2. Email — Gmail App Password (OPTIONAL)
> Only needed if you want real confirmation emails. Appointments work without it.

1. Go to https://myaccount.google.com → Security
2. Enable 2-Step Verification
3. Search "App Passwords" → Generate for "Mail"
4. Update `backend/.env`:
   ```
   EMAIL_USER=yourgmail@gmail.com
   EMAIL_PASS=xxxx xxxx xxxx xxxx   ← the 16-char app password
   ```

### 3. No other API keys needed!
- JWT uses your local `JWT_SECRET` (already set)
- Socket.IO is self-hosted
- No payment gateway, no external services required

---

## 🚀 Running the Project (Development)

### Option A — Manual (2 terminals)

**Terminal 1 — Backend:**
```powershell
cd "C:\Users\Saahil Saitwal\OneDrive\Desktop\MedQueue\backend"
npm run dev
# Expected: 🏥 MedQueue server running on port 5000
#           ✅ MongoDB Connected: localhost
```

**Terminal 2 — Frontend:**
```powershell
cd "C:\Users\Saahil Saitwal\OneDrive\Desktop\MedQueue\frontend"
npm run dev
# Expected: VITE ready in ~1s → http://localhost:5173/
```

### Option B — Docker (all-in-one)
```powershell
cd "C:\Users\Saahil Saitwal\OneDrive\Desktop\MedQueue"
docker-compose up -d
```
- Frontend: http://localhost:5173
- Backend API: http://localhost:5000/api
- MongoDB GUI: http://localhost:8081 (admin / medqueue123)

---

## 🗄️ Viewing the Database

### MongoDB Compass (Recommended)
1. Download: https://www.mongodb.com/try/download/compass
2. Connect string: `mongodb://localhost:27017`
3. Open `medqueue` database → browse `users`, `doctors`, `appointments`, `queues`

### Mongo Express (via Docker)
```powershell
docker-compose up -d mongo-express
```
Then open http://localhost:8081 → login: `admin` / `medqueue123`

---

## 🧪 Test Flow (Manual)

### 1. Register a Patient
```
POST http://localhost:5000/api/auth/register
{
  "name": "Rahul Sharma",
  "email": "rahul@test.com",
  "password": "test1234",
  "role": "patient"
}
```

### 2. Register a Doctor
```
POST http://localhost:5000/api/auth/register
{
  "name": "Dr. Priya Mehta",
  "email": "priya@test.com",
  "password": "test1234",
  "role": "doctor"
}
```

### 3. Create Doctor Profile (use doctor token)
```
POST http://localhost:5000/api/doctors/profile
Authorization: Bearer <doctor_token>
{
  "specialization": "Cardiology",
  "experience": 8,
  "consultationFee": 500,
  "hospital": "Apollo Hospital",
  "location": "Mumbai",
  "bio": "Senior cardiologist with 8 years experience."
}
```

### 4. Book Appointment (use patient token)
```
POST http://localhost:5000/api/appointments
Authorization: Bearer <patient_token>
{
  "doctorId": "<doctor_profile_id>",
  "appointmentDate": "2025-05-16T00:00:00.000Z",
  "timeSlot": { "start": "09:00", "end": "09:30" },
  "symptoms": "Chest pain",
  "type": "in-person"
}
```

### 5. Test via Browser (UI)
1. http://localhost:5173 — Home page
2. `/register` — Register patient & doctor
3. `/doctors` — Browse doctors
4. `/book/:doctorId` — Book appointment (login as patient)
5. `/my-appointments` — Patient dashboard
6. `/doctor-dashboard` — Doctor queue management
7. `/queue-status/:appointmentId` — Live queue tracker

---

## 📡 Full API Reference

| Method | Endpoint | Role | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | Public | Register user |
| POST | `/api/auth/login` | Public | Login |
| GET | `/api/auth/me` | Any | Get current user |
| PUT | `/api/auth/profile` | Any | Update name/phone |
| PUT | `/api/auth/change-password` | Any | Change password |
| GET | `/api/doctors` | Public | List doctors (search/filter/sort) |
| GET | `/api/doctors/specializations` | Public | Unique specialization list |
| GET | `/api/doctors/:id` | Public | Get doctor by ID |
| GET | `/api/doctors/my-profile` | Doctor | Get own profile |
| POST | `/api/doctors/profile` | Doctor | Create doctor profile |
| PUT | `/api/doctors/profile` | Doctor | Update doctor profile |
| POST | `/api/doctors/:id/rate` | Patient | Rate a doctor (1-5) |
| POST | `/api/appointments` | Patient | Book appointment |
| GET | `/api/appointments/my-appointments` | Patient | Patient's appointments |
| GET | `/api/appointments/doctor-appointments` | Doctor | Doctor's appointments |
| GET | `/api/appointments/:id` | Any | Single appointment |
| PUT | `/api/appointments/:id/status` | Doctor | Update status |
| PUT | `/api/appointments/:id/cancel` | Any | Cancel appointment |
| GET | `/api/queue/:doctorId` | Public | Today's queue |
| GET | `/api/queue/position/:appointmentId` | Patient | Queue position |
| POST | `/api/queue/:doctorId/next` | Doctor | Call next patient |
| GET | `/api/queue/:doctorId/stats` | Doctor | Queue stats |

---

## ⚡ Real-Time Socket.IO Events

| Event | Direction | Trigger |
|-------|-----------|---------|
| `join-patient-room` | Client → Server | Patient connects |
| `join-doctor-room` | Client → Server | Doctor connects |
| `new-appointment` | Server → Doctor | Patient books |
| `appointment-update` | Server → Patient | Status changed |
| `your-turn` | Server → Patient | Doctor calls next |
| `queue-update` | Server → Doctor | Queue changes |

---

## 🔧 Known Warnings (Non-Fatal)

```
[MONGODB DRIVER] Warning: useNewUrlParser is deprecated
[MONGODB DRIVER] Warning: useUnifiedTopology is deprecated
```
These are harmless — newer MongoDB driver doesn't need these options. Safe to ignore.

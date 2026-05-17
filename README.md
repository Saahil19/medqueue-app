# 🏥 MedQueue — Smart OPD Queue & Telemedicine Booking System

MedQueue is a premium, full-stack hospital outpatient department (OPD) queue management and telemedicine platform. It bridges the gap between patient queues and doctor efficiency using **real-time WebSocket updates, peer-to-peer WebRTC video consultations, and an AI-powered RAG (Retrieval-Augmented Generation) symptom triage assistant.**

---

## ✨ Features

### 🧠 1. Smart Triage & Symptom Checker (GenAI + RAG)
* **MedBot AI:** A global, floating, 1-on-1 virtual assistant powered by **Google Gemini 2.5 Flash** and a custom **14-specialty Medical Triage Knowledge Base**.
* **Smart RAG Routing:** Classifies patient symptoms into relevant specializations (Orthopedics, Cardiology, Ophthalmology, etc.) using key-phrase word-scoring.
* **Direct Doctor Matching:** Instantly pulls active doctors from the MongoDB database matching the recommended specialty and displays clickable booking cards directly inside the chat interface.

### 📹 2. P2P Video Consultation (WebRTC)
* **Zero-Config Telemedicine:** Real-time peer-to-peer audio/video calls using the **Jitsi Meet SDK**.
* **Dynamic Triggers:** As soon as a doctor calls the patient's token number, the status changes to *"In Progress"* and both Doctor and Patient screens instantly get a **"Join Video Call"** button via WebSockets.
* **Automatic Layouts:** Handles browser camera/microphone permissions, network firewalls, and automatically redirects participants back to their dashboards upon hanging up.

### 🔢 3. Live Queue Tracking & Smart Scheduling
* **Interactive Token Tracking:** Patients get a real-time progress tracker (`QueueStatus`) showing live active queues, average wait times, and how many patients are ahead of them.
* **Custom Availability Planner:** Doctors can edit their weekly working days, start/end times, and average patient slot durations (e.g., 15 mins vs 30 mins) via their **Doctor Dashboard Profile Editor**.
* **Date-Sensitive Live Queues:** Automatic patient-queuing mechanics filter live data based on *today's date* to keep OPD rooms organized.

---

## 🛠️ Tech Stack

* **Frontend:** React (Vite), React Router, Context API, Axios, Tailwind CSS (Vanilla Dark-Modern Design Tokens)
* **Backend:** Node.js, Express.js, Socket.IO, `@google/generative-ai` SDK, `@jitsi/react-sdk`
* **Database:** MongoDB (Mongoose schemas)
* **Real-time:** WebSockets (Socket.IO) & P2P WebRTC

---

## 🚀 Getting Started

### 1. Clone the project
```bash
git clone https://github.com/yourusername/medqueue-app.git
cd medqueue-app
```

### 2. Set up the Backend
1. Go to the `backend/` directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create a `.env` file from the example:
   ```bash
   cp .env.example .env
   ```
4. Configure your `.env` variables (e.g., your MongoDB connection string and your Gemini API Key from Google AI Studio).

5. Start the backend developer server:
   ```bash
   npm run dev
   ```

### 3. Set up the Frontend
1. Open a new terminal and go to the `frontend/` directory:
   ```bash
   cd ../frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```

---

## 🔒 License
This project is open-source and available under the [MIT License](LICENSE).

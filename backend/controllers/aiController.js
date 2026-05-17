const asyncHandler = require('express-async-handler');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { retrieveRelevantContext } = require('../data/medicalKnowledge');
const Doctor = require('../models/Doctor');

// Lazy-initialize the Gemini client (only when API key is set)
let gemini = null;
const getGemini = () => {
  if (!gemini) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) throw new Error('GEMINI_API_KEY is not set in environment variables');
    gemini = new GoogleGenerativeAI(key);
  }
  return gemini;
};

/**
 * @desc   AI Symptom Checker — RAG-powered triage
 * @route  POST /api/ai/symptom-check
 * @access Public (no auth required so new users can try it)
 */
const symptomCheck = asyncHandler(async (req, res) => {
  const { symptoms, conversationHistory = [] } = req.body;

  if (!symptoms || symptoms.trim().length < 3) {
    res.status(400);
    throw new Error('Please describe your symptoms in more detail.');
  }

  // ── STEP 1: RAG Retrieval ─────────────────────────────────────────────────
  // Retrieve the most relevant medical triage guidelines from our knowledge base
  const relevantChunks = retrieveRelevantContext(symptoms, 3);
  const ragContext = relevantChunks.map((c) => c.content).join('\n\n---\n\n');
  const recommendedSpecializations = [...new Set(relevantChunks.map((c) => c.specialization))];
  const urgencyLevel = relevantChunks.some((c) => c.triage === 'urgent') ? 'urgent'
    : relevantChunks.some((c) => c.triage === 'moderate') ? 'moderate' : 'routine';

  // ── STEP 2: Fetch available doctors for recommended specializations ────────
  // This grounds the AI response in REAL doctors available on the platform
  const availableDoctors = await Doctor.find({
    specialization: { $in: recommendedSpecializations.map((s) => new RegExp(s, 'i')) },
    isAcceptingAppointments: true,
  })
    .populate('user', 'name')
    .select('specialization hospital consultationFee rating user')
    .limit(3);

  const doctorContext = availableDoctors.length > 0
    ? `Available Doctors on MedQueue:\n${availableDoctors.map(
        (d) => `- Dr. ${d.user?.name} (${d.specialization}) at ${d.hospital || 'clinic'} — ₹${d.consultationFee}`
      ).join('\n')}`
    : 'No doctors currently available for these specializations on the platform.';

  // ── STEP 3: Build the Gemini Prompt ───────────────────────────────────────
  const systemPrompt = `You are MedBot, a compassionate AI medical triage assistant for MedQueue, a hospital appointment platform in India. Your job is to help patients understand which type of doctor they should see based on their symptoms.

IMPORTANT RULES:
1. You are NOT a doctor. ALWAYS include a disclaimer that this is NOT a substitute for professional medical advice.
2. For any emergency symptoms (chest pain, stroke signs, severe breathing difficulty, uncontrolled bleeding), ALWAYS urge the patient to call emergency services or go to an ER immediately.
3. Keep responses warm, clear, and concise. Use bullet points. Avoid overwhelming medical jargon.
4. NEVER diagnose a specific disease. Only suggest which specialist to see.
5. After your recommendation, ask if they would like to see available doctors on the platform.

RETRIEVED MEDICAL TRIAGE GUIDELINES (RAG Context):
${ragContext}

${doctorContext}

Urgency Level Detected: ${urgencyLevel.toUpperCase()}
Recommended Specialist(s): ${recommendedSpecializations.join(', ')}`;

  const model = getGemini().getGenerativeModel({
    model: 'gemini-2.5-flash',
    systemInstruction: systemPrompt,
  });

  // Gemini REQUIRES history to start with a 'user' turn.
  // The frontend passes all prior messages including the bot's greeting (role='assistant').
  // We must strip any leading 'assistant'/'model' messages before passing to Gemini.
  const rawHistory = conversationHistory.map((msg) => ({
    role: msg.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: msg.content }],
  }));

  // Find the index of the first 'user' message and slice from there
  const firstUserIndex = rawHistory.findIndex((m) => m.role === 'user');
  const validHistory = firstUserIndex >= 0 ? rawHistory.slice(firstUserIndex) : [];

  const chat = model.startChat({ history: validHistory });

  // ── STEP 5: Generate response ─────────────────────────────────────────────
  const result = await chat.sendMessage(symptoms);
  const aiText = result.response.text();

  // ── STEP 6: Return structured response ────────────────────────────────────
  res.json({
    success: true,
    response: aiText,
    metadata: {
      recommendedSpecializations,
      urgencyLevel,
      availableDoctors: availableDoctors.map((d) => ({
        _id: d._id,
        name: `Dr. ${d.user?.name}`,
        specialization: d.specialization,
        hospital: d.hospital,
        consultationFee: d.consultationFee,
        rating: d.rating,
      })),
    },
  });
});

/**
 * @desc   Health check for AI module
 * @route  GET /api/ai/status
 * @access Public
 */
const aiStatus = asyncHandler(async (req, res) => {
  const hasKey = !!process.env.GEMINI_API_KEY;
  res.json({
    success: true,
    aiEnabled: hasKey,
    message: hasKey ? 'AI Symptom Checker is active' : 'GEMINI_API_KEY not configured',
  });
});

module.exports = { symptomCheck, aiStatus };

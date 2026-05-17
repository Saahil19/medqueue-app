/**
 * MedQueue Medical Triage Knowledge Base
 * This is the RAG (Retrieval-Augmented Generation) context corpus.
 * Each entry = one "document chunk" that gets retrieved based on symptom keywords.
 * The LLM uses this as authoritative medical context to ground its recommendations.
 */

const medicalKnowledge = [
  {
    id: 'cardiology-1',
    specialization: 'Cardiology',
    keywords: ['chest pain', 'chest tightness', 'heart pounding', 'palpitations', 'irregular heartbeat', 'shortness of breath', 'breathlessness', 'sweating', 'left arm pain', 'jaw pain', 'heart attack'],
    triage: 'urgent',
    content: `
      Cardiology Triage Guidelines:
      - Chest pain, especially with radiation to left arm or jaw: URGENT — possible myocardial infarction. Recommend immediate emergency care.
      - Palpitations with dizziness or fainting: may indicate arrhythmia; refer to Cardiology urgently.
      - Shortness of breath on exertion with swollen ankles: may indicate heart failure; refer to Cardiology.
      - High blood pressure with persistent headache: refer to Cardiology or General Medicine.
      - Chest tightness with sweating and nausea: possible angina or heart attack — emergency.
      Recommended Specialist: Cardiologist
    `,
  },
  {
    id: 'neurology-1',
    specialization: 'Neurology',
    keywords: ['headache', 'migraine', 'severe headache', 'head pain', 'blurry vision', 'numbness', 'tingling', 'seizure', 'tremor', 'confusion', 'memory loss', 'dizziness', 'vertigo', 'stroke', 'facial drooping', 'speech problem', 'weakness one side'],
    triage: 'urgent',
    content: `
      Neurology Triage Guidelines:
      - Sudden severe headache ("worst headache of life"): URGENT — possible subarachnoid hemorrhage.
      - Facial drooping + arm weakness + slurred speech: EMERGENCY — possible stroke (FAST protocol).
      - Chronic migraine with aura, photophobia, nausea: refer to Neurology.
      - Numbness or tingling in limbs: may indicate peripheral neuropathy or MS; refer to Neurology.
      - Seizures, episodes of loss of consciousness: refer to Neurology urgently.
      - Blurry vision with severe headache: could indicate increased intracranial pressure; urgent referral.
      - Memory loss in elderly patients: possible early dementia; refer to Neurology or Geriatrics.
      Recommended Specialist: Neurologist
    `,
  },
  {
    id: 'ophthalmology-1',
    specialization: 'Ophthalmology',
    keywords: ['blurry vision', 'eye pain', 'red eye', 'vision loss', 'double vision', 'eye discharge', 'watery eyes', 'floaters', 'flashes of light', 'squinting', 'blindness', 'cataracts', 'glaucoma'],
    triage: 'moderate',
    content: `
      Ophthalmology Triage Guidelines:
      - Sudden vision loss: URGENT — possible retinal detachment or stroke.
      - Flashes of light or new floaters: possible retinal tear; refer to Ophthalmology urgently.
      - Red painful eye with vision changes: possible acute angle-closure glaucoma; emergency.
      - Double vision (diplopia): may indicate nerve palsy or thyroid eye disease.
      - Eye discharge and redness: likely conjunctivitis; can be managed by GP or Ophthalmology.
      - Gradual vision loss: may indicate cataracts or macular degeneration; refer to Ophthalmology.
      Recommended Specialist: Ophthalmologist
    `,
  },
  {
    id: 'orthopedics-1',
    specialization: 'Orthopedics',
    keywords: ['joint', 'muscle', 'swelling', 'joint pain', 'knee pain', 'back pain', 'spine pain', 'fracture', 'broken bone', 'shoulder pain', 'hip pain', 'wrist pain', 'ankle pain', 'sports injury', 'swollen joint', 'bone pain', 'limping', 'stiffness', 'cannot walk', 'disc', 'slipped disc'],
    triage: 'routine',
    content: `
      Orthopedics Triage Guidelines:
      - Acute trauma with deformity or inability to bear weight: urgent — possible fracture.
      - Lower back pain radiating down leg (sciatica): refer to Orthopedics or Spine specialist.
      - Joint swelling with restricted movement post-injury: possible ligament tear or fracture.
      - Chronic joint pain with morning stiffness: may indicate osteoarthritis; refer to Orthopedics or Rheumatology.
      - Neck pain with arm numbness: may indicate cervical disc herniation.
      - Sports injuries (sprain, strain, ACL): refer to Orthopedics or Sports Medicine.
      Recommended Specialist: Orthopedic Surgeon
    `,
  },
  {
    id: 'dermatology-1',
    specialization: 'Dermatology',
    keywords: ['skin rash', 'rash', 'itching', 'eczema', 'psoriasis', 'acne', 'skin lesion', 'mole', 'darkening skin', 'hives', 'blisters', 'peeling skin', 'dry skin', 'hair loss', 'alopecia', 'nail problem', 'warts'],
    triage: 'routine',
    content: `
      Dermatology Triage Guidelines:
      - Rapidly spreading rash with fever: URGENT — possible severe infection or drug reaction.
      - Changing mole (ABCDE rule — asymmetry, border, color, diameter, evolving): urgent referral for melanoma screening.
      - Chronic itchy rash: may indicate eczema, psoriasis, or contact dermatitis.
      - Acne with scarring: refer to Dermatology for isotretinoin or advanced treatment.
      - Hair loss (diffuse or patchy): may indicate alopecia areata or hormonal causes; refer to Dermatology or Endocrinology.
      Recommended Specialist: Dermatologist
    `,
  },
  {
    id: 'gastroenterology-1',
    specialization: 'Gastroenterology',
    keywords: ['stomach pain', 'abdominal pain', 'nausea', 'vomiting', 'diarrhea', 'constipation', 'blood in stool', 'heartburn', 'acid reflux', 'indigestion', 'bloating', 'gas', 'jaundice', 'liver pain', 'swallowing difficulty', 'bowel', 'irritable bowel', 'IBS', 'crohns', 'ulcer'],
    triage: 'moderate',
    content: `
      Gastroenterology Triage Guidelines:
      - Blood in stool or vomiting blood: URGENT — possible GI bleed.
      - Severe abdominal pain with rigidity: EMERGENCY — possible perforation or appendicitis.
      - Jaundice (yellow skin/eyes): refer to Gastroenterology or Hepatology urgently.
      - Chronic acid reflux unresponsive to antacids: refer to Gastroenterology for endoscopy.
      - Unexplained weight loss with bowel changes: urgent referral to rule out malignancy.
      - Chronic diarrhea or constipation alternating: may indicate IBS or IBD.
      Recommended Specialist: Gastroenterologist
    `,
  },
  {
    id: 'pulmonology-1',
    specialization: 'Pulmonology',
    keywords: ['cough', 'chronic cough', 'breathing difficulty', 'breathlessness', 'wheezing', 'asthma', 'shortness of breath', 'chest congestion', 'coughing blood', 'TB', 'tuberculosis', 'COPD', 'oxygen', 'sputum', 'pneumonia'],
    triage: 'moderate',
    content: `
      Pulmonology Triage Guidelines:
      - Coughing up blood (hemoptysis): URGENT — refer to Pulmonology.
      - Severe breathlessness at rest: possible acute asthma attack or COPD exacerbation; emergency.
      - Chronic cough lasting >3 weeks: refer to Pulmonology to rule out TB or malignancy.
      - Wheezing with breathlessness: may indicate asthma; refer to Pulmonology.
      - Persistent low-grade fever with productive cough: possible pneumonia or TB.
      Recommended Specialist: Pulmonologist
    `,
  },
  {
    id: 'endocrinology-1',
    specialization: 'Endocrinology',
    keywords: ['diabetes', 'blood sugar', 'thyroid', 'weight gain', 'weight loss', 'excessive thirst', 'frequent urination', 'fatigue', 'always tired', 'hormones', 'hair falling', 'cold intolerance', 'heat intolerance', 'palpitations', 'sweating night', 'irregular periods'],
    triage: 'routine',
    content: `
      Endocrinology Triage Guidelines:
      - Excessive thirst + frequent urination + weight loss: possible undiagnosed diabetes; refer to Endocrinology.
      - Unexplained weight gain with fatigue and cold intolerance: possible hypothyroidism.
      - Weight loss with heat intolerance and palpitations: possible hyperthyroidism.
      - Irregular periods with weight gain and facial hair: possible PCOS; refer to Endocrinology or Gynecology.
      - Persistently high blood sugar despite medication: refer to Endocrinologist for management.
      Recommended Specialist: Endocrinologist
    `,
  },
  {
    id: 'gynecology-1',
    specialization: 'Gynecology',
    keywords: ['irregular periods', 'menstrual pain', 'vaginal discharge', 'pregnancy', 'fertility', 'PCOS', 'menopause', 'pelvic pain', 'ovarian cyst', 'uterus problem', 'breast lump', 'breast pain', 'contraception'],
    triage: 'routine',
    content: `
      Gynecology Triage Guidelines:
      - Severe pelvic pain: URGENT — possible ectopic pregnancy or ovarian torsion.
      - Breast lump, especially in women over 40: urgent referral for mammogram.
      - Irregular menstrual cycles with pain: may indicate PCOS, endometriosis; refer to Gynecology.
      - Abnormal vaginal discharge with odor: possible infection; refer to Gynecology.
      - Pregnancy concerns or family planning: refer to Obstetrics & Gynecology.
      Recommended Specialist: Gynecologist / Obstetrician
    `,
  },
  {
    id: 'ent-1',
    specialization: 'ENT',
    keywords: ['ear pain', 'ear ache', 'hearing loss', 'ringing in ear', 'tinnitus', 'nose bleed', 'stuffy nose', 'sore throat', 'throat pain', 'hoarse voice', 'tonsils', 'snoring', 'sleep apnea', 'sinus', 'sinusitis', 'runny nose', 'smell loss', 'taste loss', 'difficulty swallowing'],
    triage: 'routine',
    content: `
      ENT (Ear, Nose & Throat) Triage Guidelines:
      - Sudden hearing loss: URGENT — requires immediate ENT assessment.
      - Severe nose bleed not stopping: urgent ENT evaluation.
      - Difficulty swallowing solids and liquids: refer to ENT or Gastroenterology.
      - Chronic hoarse voice >3 weeks: refer to ENT to rule out laryngeal pathology.
      - Recurrent sore throat with fever: may indicate tonsillitis; refer to ENT.
      - Snoring with daytime sleepiness: possible sleep apnea; refer to ENT or Pulmonology.
      Recommended Specialist: ENT (Otolaryngologist)
    `,
  },
  {
    id: 'psychiatry-1',
    specialization: 'Psychiatry',
    keywords: ['depression', 'anxiety', 'stress', 'mental health', 'suicidal', 'panic attack', 'mood swings', 'insomnia', 'sleeping problems', 'hallucinations', 'paranoia', 'eating disorder', 'OCD', 'PTSD', 'bipolar'],
    triage: 'moderate',
    content: `
      Psychiatry Triage Guidelines:
      - Suicidal ideation or self-harm: EMERGENCY — immediate psychiatric assessment.
      - Hallucinations or delusions: urgent psychiatric referral.
      - Severe depression with inability to function: refer to Psychiatry.
      - Panic attacks with no physical cause found: refer to Psychiatry or Psychology.
      - Chronic sleep disturbance with mood changes: refer to Psychiatry.
      - Eating disorders (anorexia, bulimia): refer to Psychiatry and Nutrition.
      Recommended Specialist: Psychiatrist or Psychologist
    `,
  },
  {
    id: 'urology-1',
    specialization: 'Urology',
    keywords: ['urinary problem', 'burning urination', 'blood in urine', 'frequent urination', 'kidney stone', 'kidney pain', 'prostate', 'urinary tract infection', 'UTI', 'incontinence', 'testicular pain', 'erectile dysfunction'],
    triage: 'moderate',
    content: `
      Urology Triage Guidelines:
      - Blood in urine (hematuria): URGENT — refer to Urology.
      - Severe flank pain radiating to groin: possible kidney stone; urgent assessment.
      - Urinary retention (cannot urinate): EMERGENCY.
      - Burning urination with frequency: likely UTI; can start with GP, refer if recurrent.
      - Testicular pain or swelling: URGENT — rule out testicular torsion.
      - Prostate symptoms in men over 50: refer to Urology for PSA screening.
      Recommended Specialist: Urologist
    `,
  },
  {
    id: 'general-medicine-1',
    specialization: 'General Medicine',
    keywords: ['fever', 'cold', 'flu', 'body pain', 'weakness', 'fatigue', 'general checkup', 'health checkup', 'not feeling well', 'infection', 'cough', 'runny nose', 'appetite loss', 'weight loss'],
    triage: 'routine',
    content: `
      General Medicine Triage Guidelines:
      - Fever with body ache and runny nose: likely viral upper respiratory infection; see General Physician.
      - Persistent fever >5 days: refer to General Medicine to rule out typhoid, malaria, etc.
      - Unexplained fatigue and weakness: General Medicine workup first (blood tests).
      - Routine health checkup: General Physician or Internal Medicine.
      - Multiple non-specific symptoms: start with General Medicine for initial evaluation.
      Recommended Specialist: General Physician / Internal Medicine
    `,
  },
  {
    id: 'pediatrics-1',
    specialization: 'Pediatrics',
    keywords: ['child', 'baby', 'infant', 'toddler', 'kid', 'my son', 'my daughter', 'years old', 'pediatric', 'vaccination', 'growth', 'development delay', 'fever in child', 'child cough'],
    triage: 'routine',
    content: `
      Pediatrics Triage Guidelines:
      - Fever >39°C in infants under 3 months: URGENT.
      - Seizure in a child: URGENT — pediatric emergency.
      - Developmental delay (speech, walking): refer to Pediatrics or Pediatric Neurology.
      - Recurring ear infections in children: refer to Pediatrics or ENT.
      - Vaccination schedule and well-child visits: refer to Pediatrician.
      Recommended Specialist: Pediatrician
    `,
  },
];

/**
 * RAG Retrieval Function
 * Finds the most relevant knowledge chunks based on symptom keyword matching.
 * Returns top-N relevant chunks to be used as context for the LLM.
 */
function retrieveRelevantContext(symptoms, topN = 3) {
  const lowerSymptoms = symptoms.toLowerCase();

  const words = lowerSymptoms.split(/\W+/).filter(w => w.length > 3);

  // Score each knowledge entry by keyword overlap
  const scored = medicalKnowledge.map((entry) => {
    let score = 0;
    
    // 1. Exact phrase matches (High Priority)
    entry.keywords.forEach((kw) => {
      if (lowerSymptoms.includes(kw.toLowerCase())) score += 5;
    });

    // 2. Individual word matches (Secondary Priority)
    words.forEach((word) => {
      entry.keywords.forEach((kw) => {
        if (kw.toLowerCase().includes(word)) score += 1;
      });
    });

    return { ...entry, score };
  });

  // Sort by score descending, take top N with at least 1 match
  const relevant = scored
    .filter((e) => e.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topN);

  // If nothing matched, fall back to General Medicine
  if (relevant.length === 0) {
    return medicalKnowledge.filter((e) => e.id === 'general-medicine-1');
  }

  return relevant;
}

module.exports = { medicalKnowledge, retrieveRelevantContext };

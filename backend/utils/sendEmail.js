const nodemailer = require('nodemailer');

/**
 * Send an email using nodemailer
 * @param {Object} options - { to, subject, html }
 */
const sendEmail = async ({ to, subject, html }) => {
  const transporter = nodemailer.createTransport({
    host: process.env.EMAIL_HOST,
    port: Number(process.env.EMAIL_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  const mailOptions = {
    from: process.env.EMAIL_FROM || 'MedQueue <noreply@medqueue.com>',
    to,
    subject,
    html,
  };

  const info = await transporter.sendMail(mailOptions);
  console.log(`📧 Email sent: ${info.messageId}`);
  return info;
};

/**
 * Send appointment confirmation email
 */
const sendAppointmentConfirmation = async ({ patientEmail, patientName, doctorName, date, timeSlot, queueNumber }) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #080d14; color: #f0f6ff; padding: 32px; border-radius: 16px; border: 1px solid #1e3148;">
      <h1 style="color: #00d4ff; margin-bottom: 8px;">✅ Appointment Confirmed</h1>
      <p style="color: #94a3b8; margin-bottom: 24px;">Your appointment has been booked successfully.</p>
      
      <div style="background: #111b27; border-radius: 12px; padding: 20px; margin-bottom: 24px; border: 1px solid #1e3148;">
        <p><strong>Patient:</strong> ${patientName}</p>
        <p><strong>Doctor:</strong> Dr. ${doctorName}</p>
        <p><strong>Date:</strong> ${date}</p>
        <p><strong>Time:</strong> ${timeSlot}</p>
        <p><strong>Queue Token:</strong> <span style="color: #00d4ff; font-weight: bold; font-size: 20px;">${queueNumber}</span></p>
      </div>
      
      <p style="color: #94a3b8; font-size: 13px;">Please arrive 10 minutes before your scheduled time. Bring this token number for reference.</p>
      <p style="color: #4a6080; font-size: 12px; margin-top: 24px;">— MedQueue Team</p>
    </div>
  `;

  return sendEmail({
    to: patientEmail,
    subject: `Appointment Confirmed — Token #${queueNumber}`,
    html,
  });
};

/**
 * Send "Your turn is coming up" notification
 */
const sendQueueAlert = async ({ patientEmail, patientName, doctorName, queueNumber, patientsAhead }) => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #080d14; color: #f0f6ff; padding: 32px; border-radius: 16px; border: 1px solid #1e3148;">
      <h1 style="color: #f59e0b; margin-bottom: 8px;">⏰ Your Turn is Coming Up!</h1>
      <p style="color: #94a3b8; margin-bottom: 24px;">Hi ${patientName}, please be ready.</p>
      <div style="background: #111b27; border-radius: 12px; padding: 20px; border: 1px solid #1e3148;">
        <p><strong>Doctor:</strong> Dr. ${doctorName}</p>
        <p><strong>Your Token:</strong> <span style="color: #00d4ff; font-weight: bold; font-size: 20px;">${queueNumber}</span></p>
        <p><strong>Patients Ahead:</strong> ${patientsAhead}</p>
      </div>
      <p style="color: #94a3b8; font-size: 13px; margin-top: 16px;">Please proceed to the waiting area if you haven't already.</p>
    </div>
  `;

  return sendEmail({
    to: patientEmail,
    subject: `Queue Alert — ${patientsAhead} patient(s) ahead of you`,
    html,
  });
};

module.exports = { sendEmail, sendAppointmentConfirmation, sendQueueAlert };

const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  tls: { rejectUnauthorized: false }
});

const base = (body) => `
<!DOCTYPE html><html><body style="margin:0;background:#f4f6f8;font-family:'Segoe UI',sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px;">
<tr><td align="center"><table width="600" style="background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,.1);">
<tr><td style="background:linear-gradient(135deg,#10B981,#8B5CF6);padding:28px 32px;text-align:center;">
<h1 style="margin:0;color:#fff;font-size:22px;">MTIET AI & DS Department</h1>
<p style="margin:4px 0 0;color:rgba(255,255,255,.8);font-size:13px;">Mother Theresa Institute of Engineering & Technology</p>
</td></tr>
<tr><td style="padding:32px;">${body}</td></tr>
<tr><td style="background:#f8f9fa;padding:16px 32px;text-align:center;border-top:1px solid #e9ecef;">
<p style="margin:0;color:#94a3b8;font-size:12px;">© 2024 MTIET · Palamaner, Chittoor, AP 517408</p>
</td></tr>
</table></td></tr></table></body></html>`;

const send = async ({ to, subject, html }) => {
  try {
    const info = await transporter.sendMail({
      from: `"${process.env.FROM_NAME}" <${process.env.FROM_EMAIL}>`,
      to, subject, html
    });
    console.log('📧 Email sent:', info.messageId);
    return { success: true };
  } catch (err) {
    console.error('❌ Email error:', err.message);
    return { success: false, error: err.message };
  }
};

exports.sendWelcomeEmail = (to, name, role, loginId) => send({
  to, subject: 'Welcome to MTIET Portal!',
  html: base(`<h2 style="color:#10B981;">Welcome, ${name}! 🎉</h2>
    <p>Your MTIET portal account is ready.</p>
    <div style="background:#f0fdf4;border-radius:8px;padding:20px;margin:16px 0;">
      <p><b>Role:</b> ${role.toUpperCase()}</p>
      <p><b>Login ID:</b> ${loginId}</p>
    </div>
    <a href="${process.env.CLIENT_URL}" style="background:#10B981;color:#fff;padding:12px 28px;border-radius:8px;text-decoration:none;font-weight:700;">Access Portal →</a>`)
});

exports.sendAdmissionReceived = (to, name, appId) => send({
  to, subject: `Application Received — ${appId}`,
  html: base(`<h2 style="color:#10B981;">Application Received! 📝</h2>
    <p>Dear ${name}, we received your admission application for B.Tech AI & DS.</p>
    <div style="background:#f0fdf4;border-radius:8px;padding:20px;margin:16px 0;">
      <p style="font-size:18px;font-weight:700;color:#065f46;">Application ID: ${appId}</p>
      <p style="color:#555;font-size:13px;">Save this for tracking your application status.</p>
    </div>
    <p>Our committee will review within 3-5 working days.</p>`)
});

exports.sendAdmissionApproved = (to, name, reportingDate) => send({
  to, subject: 'Congratulations! Admission Approved 🎉',
  html: base(`<h2 style="color:#10B981;">Congratulations, ${name}! 🎉</h2>
    <p>Your admission to <b>B.Tech AI & Data Science</b> has been <b style="color:#10B981;">APPROVED</b>.</p>
    <div style="background:#f0fdf4;border:2px solid #10B981;border-radius:8px;padding:20px;margin:16px 0;">
      <h3 style="color:#065f46;margin:0 0 10px;">Reporting Date: ${reportingDate}</h3>
      <p>📍 MTIET Campus, Palamaner Road, Chittoor</p>
    </div>
    <p><b>Documents to Bring (originals + 2 copies):</b> SSC Memo, Inter Memo, Transfer Certificate, Aadhaar, 10 Photos</p>`)
});

exports.sendAdmissionRejected = (to, name, reason) => send({
  to, subject: 'MTIET Admission Application Update',
  html: base(`<h2 style="color:#ef4444;">Application Status Update</h2>
    <p>Dear ${name}, we regret to inform you that your application could not be approved at this time.</p>
    ${reason ? `<div style="background:#fef2f2;border-radius:8px;padding:16px;margin:16px 0;"><b>Reason:</b> ${reason}</div>` : ''}
    <p>You may apply again in the next admission cycle.</p>`)
});

exports.sendResultPublished = (to, name, semester, sgpa) => send({
  to, subject: `Semester ${semester} Results Published`,
  html: base(`<h2 style="color:#10B981;">Semester ${semester} Results 📊</h2>
    <p>Dear ${name}, your Semester ${semester} results are now available.</p>
    <div style="text-align:center;background:#f0fdf4;border-radius:8px;padding:28px;margin:16px 0;">
      <div style="font-size:48px;font-weight:900;color:#10B981;">${sgpa}</div>
      <div style="color:#555;">SGPA — Semester ${semester}</div>
    </div>
    <a href="${process.env.CLIENT_URL}" style="background:#10B981;color:#fff;padding:12px 28px;border-radius:8px;text-decoration:none;">View Full Results →</a>`)
});

exports.sendAttendanceAlert = (to, name, subject, pct) => send({
  to, subject: `⚠️ Low Attendance Alert — ${subject}`,
  html: base(`<h2 style="color:#f59e0b;">Attendance Alert ⚠️</h2>
    <p>Dear ${name}, your attendance in <b>${subject}</b> has dropped below 75%.</p>
    <div style="text-align:center;background:#fef9c3;border:2px solid #f59e0b;border-radius:8px;padding:28px;margin:16px 0;">
      <div style="font-size:48px;font-weight:900;color:#92400e;">${pct}%</div>
      <div style="color:#92400e;">Current Attendance in ${subject}</div>
    </div>
    <p style="color:#ef4444;font-weight:700;">Students below 75% may be detained from examinations.</p>`)
});

exports.sendBulkEmail = (recipients, subject, body) => send({
  to: recipients.join(','), subject,
  html: base(`<div style="color:#475569;line-height:1.8;">${body}</div>`)
});

exports.sendEventNotification = (to, name, event) => send({
  to, subject: `New Event: ${event.title}`,
  html: base(`<h2 style="color:#8B5CF6;">New Event Announced 🎉</h2>
    <p>Dear ${name},</p>
    <h3>${event.title}</h3>
    <div style="background:#f5f3ff;border-radius:8px;padding:16px;margin:16px 0;">
      <p>📅 Date: <b>${new Date(event.date).toDateString()}</b></p>
      <p>📍 Venue: <b>${event.venue || 'MTIET Campus'}</b></p>
      <p>🏷 Type: <b>${event.type}</b></p>
      ${event.prize ? `<p>🏆 Prize: <b>${event.prize}</b></p>` : ''}
    </div>
    <a href="${process.env.CLIENT_URL}" style="background:#8B5CF6;color:#fff;padding:12px 28px;border-radius:8px;text-decoration:none;">Register Now →</a>`)
});

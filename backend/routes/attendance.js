const express  = require('express');
const router   = express.Router();
const { v4: uuidv4 } = require('uuid');
const { Attendance, QRSession, User } = require('../models');
const { protect, authorize } = require('../middleware/auth');
const { sendAttendanceAlert } = require('../utils/email');

// GET /api/attendance/student/:studentId — get student attendance summary
router.get('/student/:studentId', protect, async (req, res) => {
  try {
    const records = await Attendance.find({ student:req.params.studentId });
    // Summarize by subject
    const map = {};
    records.forEach(r => {
      if (!map[r.subject]) map[r.subject] = { total:0, present:0 };
      map[r.subject].total++;
      if (r.status === 'present' || r.status === 'late') map[r.subject].present++;
    });
    const summary = Object.entries(map).map(([sub, d]) => ({
      subject: sub,
      total:   d.total,
      present: d.present,
      pct:     d.total ? Math.round(d.present / d.total * 100) : 0
    }));
    res.json({ success:true, data:summary });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

// POST /api/attendance/mark — faculty marks attendance for class
router.post('/mark', protect, authorize('faculty','hod','admin'), async (req, res) => {
  try {
    const { subject, date, records, batch, section } = req.body;
    // records = [{ studentId, status }]
    const results = [];
    for (const r of records) {
      try {
        const att = await Attendance.findOneAndUpdate(
          { student:r.studentId, subject, date:new Date(date) },
          { $set:{ status:r.status, faculty:req.user._id, batch, section } },
          { upsert:true, new:true }
        );
        results.push(att);
      } catch { /* duplicate key — already marked */ }
    }
    // Emit real-time update
    const io = req.app.get('io');
    io.to(`batch_${batch}`).emit('attendance_updated', { subject, date });

    // Check for low attendance and alert
    for (const r of records) {
      if (r.status === 'absent') {
        const all = await Attendance.find({ student:r.studentId, subject });
        const pct = Math.round(all.filter(a => a.status !== 'absent').length / all.length * 100);
        if (pct < 75) {
          const student = await User.findById(r.studentId);
          if (student) sendAttendanceAlert(student.email, student.name, subject, pct).catch(()=>{});
        }
      }
    }
    res.json({ success:true, message:`Attendance marked for ${results.length} students`, data:results });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

// POST /api/attendance/qr/generate — faculty generates QR token
router.post('/qr/generate', protect, authorize('faculty','hod'), async (req, res) => {
  try {
    const { subject, batch, section } = req.body;
    const token = uuidv4().replace(/-/g,'').slice(0,12).toUpperCase();
    const session = await QRSession.create({
      token, faculty:req.user._id, subject, batch, section,
      expiresAt: new Date(Date.now() + 2*60*60*1000)
    });
    const io = req.app.get('io');
    io.to(`faculty_${req.user._id}`).emit('qr_generated', { token, subject });
    res.json({ success:true, data:{ token, expiresAt:session.expiresAt, subject } });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

// POST /api/attendance/qr/scan — student scans QR to mark present
router.post('/qr/scan', protect, authorize('student'), async (req, res) => {
  try {
    const { token } = req.body;
    const session = await QRSession.findOne({ token, expiresAt:{ $gt:new Date() } });
    if (!session) return res.status(400).json({ success:false, message:'Invalid or expired QR code' });
    if (session.scannedBy.includes(req.user._id))
      return res.status(400).json({ success:false, message:'You already scanned for this session' });

    await Attendance.findOneAndUpdate(
      { student:req.user._id, subject:session.subject, date:new Date(session.date).setHours(0,0,0,0) },
      { $set:{ status:'present', faculty:session.faculty, batch:req.user.batch, section:req.user.section } },
      { upsert:true, new:true }
    );
    session.scannedBy.push(req.user._id);
    await session.save();

    const io = req.app.get('io');
    io.to(`faculty_${session.faculty}`).emit('student_scanned', {
      student: { name:req.user.name, rollNumber:req.user.rollNumber }, subject:session.subject
    });
    res.json({ success:true, message:`Attendance marked for ${session.subject}` });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

// GET /api/attendance/report — HOD/Admin report
router.get('/report', protect, authorize('admin','hod'), async (req, res) => {
  try {
    const { batch, section, subject } = req.query;
    const q = {};
    if (subject) q.subject = subject;
    if (section) q.section = section;
    const records = await Attendance.find(q).populate('student','name rollNumber batch section');
    res.json({ success:true, count:records.length, data:records });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

module.exports = router;

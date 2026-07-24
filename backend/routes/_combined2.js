const express = require('express');
const { Complaint, Feedback, Placement, Internship, Notification, Announcement, User } = require('../models');
const { protect, authorize } = require('../middleware/auth');
const { sendBulkEmail } = require('../utils/email');

// ── COMPLAINTS ────────────────────────────────────────────────
const complaints = express.Router();

complaints.get('/', protect, authorize('admin','hod'), async (req,res) => {
  try {
    const { status } = req.query;
    const q = status ? { status } : {};
    const data = await Complaint.find(q).sort({ createdAt:-1 }).populate('raisedBy','name rollNumber');
    res.json({ success:true, data });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

complaints.get('/my', protect, async (req,res) => {
  try {
    const data = await Complaint.find({ raisedBy:req.user._id }).sort({ createdAt:-1 });
    res.json({ success:true, data });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

complaints.post('/', protect, async (req,res) => {
  try {
    const data = await Complaint.create({ ...req.body, raisedBy:req.user._id });
    const io = req.app.get('io');
    io.to('admin_room').emit('new_complaint', data);
    res.status(201).json({ success:true, data });
  } catch(err) { res.status(400).json({ success:false, message:err.message }); }
});

complaints.put('/:id', protect, authorize('admin','hod'), async (req,res) => {
  try {
    const data = await Complaint.findByIdAndUpdate(
      req.params.id,
      { ...req.body, resolvedBy:req.user._id },
      { new:true }
    );
    if (!data) return res.status(404).json({ success:false, message:'Not found' });
    res.json({ success:true, data });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

// ── FEEDBACK ──────────────────────────────────────────────────
const feedback = express.Router();

feedback.get('/', protect, authorize('faculty','hod','admin'), async (req,res) => {
  try {
    const { subject } = req.query;
    const q = subject ? { subject } : {};
    const data = await Feedback.find(q)
      .populate('student','name rollNumber')
      .populate('faculty','name')
      .sort({ createdAt:-1 });
    res.json({ success:true, data });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

feedback.post('/', protect, authorize('student'), async (req,res) => {
  try {
    const data = await Feedback.create({ ...req.body, student:req.user._id, semester:req.user.semester });
    res.status(201).json({ success:true, data });
  } catch(err) { res.status(400).json({ success:false, message:err.message }); }
});

// ── PLACEMENTS ────────────────────────────────────────────────
const placements = express.Router();

placements.get('/', protect, async (req,res) => {
  try {
    const { batch, status } = req.query;
    const q = {};
    if (batch)  q.batch  = batch;
    if (status) q.status = status;
    const data = await Placement.find(q)
      .populate('student','name rollNumber batch section email phone')
      .sort({ createdAt:-1 });
    res.json({ success:true, count:data.length, data });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

placements.get('/me', protect, authorize('student'), async (req,res) => {
  try {
    const data = await Placement.find({ student:req.user._id });
    res.json({ success:true, data });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

placements.post('/', protect, authorize('admin','hod','faculty'), async (req,res) => {
  try {
    const data = await Placement.create(req.body);
    const io = req.app.get('io');
    io.to(`student_${req.body.student}`).emit('placement_update', data);
    res.status(201).json({ success:true, data });
  } catch(err) { res.status(400).json({ success:false, message:err.message }); }
});

placements.put('/:id', protect, authorize('admin','hod'), async (req,res) => {
  try {
    const data = await Placement.findByIdAndUpdate(req.params.id, req.body, { new:true });
    if (!data) return res.status(404).json({ success:false, message:'Not found' });
    res.json({ success:true, data });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

placements.delete('/:id', protect, authorize('admin'), async (req,res) => {
  try {
    await Placement.findByIdAndDelete(req.params.id);
    res.json({ success:true, message:'Deleted' });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

// ── INTERNSHIPS ───────────────────────────────────────────────
const internships = express.Router();

internships.get('/', protect, authorize('admin','hod','faculty'), async (req,res) => {
  try {
    const data = await Internship.find()
      .populate('student','name rollNumber batch')
      .sort({ createdAt:-1 });
    res.json({ success:true, data });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

internships.get('/me', protect, authorize('student'), async (req,res) => {
  try {
    const data = await Internship.find({ student:req.user._id });
    res.json({ success:true, data });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

internships.post('/', protect, async (req,res) => {
  try {
    const studentId = req.user.role === 'student' ? req.user._id : req.body.student;
    const data = await Internship.create({ ...req.body, student:studentId, addedBy:req.user._id });
    res.status(201).json({ success:true, data });
  } catch(err) { res.status(400).json({ success:false, message:err.message }); }
});

internships.put('/:id', protect, async (req,res) => {
  try {
    const data = await Internship.findByIdAndUpdate(req.params.id, req.body, { new:true });
    if (!data) return res.status(404).json({ success:false, message:'Not found' });
    res.json({ success:true, data });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

// ── NOTIFICATIONS ─────────────────────────────────────────────
const notifications = express.Router();

notifications.get('/', protect, async (req,res) => {
  try {
    const data = await Notification.find({
      $or:[{ recipient:req.user._id },{ recipient:null }]
    }).sort({ createdAt:-1 }).limit(20);
    res.json({ success:true, data });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

notifications.put('/:id/read', protect, async (req,res) => {
  try {
    await Notification.findByIdAndUpdate(req.params.id, { read:true });
    res.json({ success:true });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

notifications.put('/read-all', protect, async (req,res) => {
  try {
    await Notification.updateMany({ recipient:req.user._id, read:false }, { read:true });
    res.json({ success:true });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

notifications.post('/broadcast', protect, authorize('admin','hod'), async (req,res) => {
  try {
    const { title, message, type, audience } = req.body;
    // Create notification for all users
    const users = await User.find(audience === 'all' ? {} : { role:audience });
    const docs  = users.map(u => ({ recipient:u._id, title, message, type, sentBy:req.user._id }));
    await Notification.insertMany(docs);
    const io = req.app.get('io');
    io.emit('broadcast_notification', { title, message, type });
    res.json({ success:true, message:`Sent to ${docs.length} users` });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

// ── ANNOUNCEMENTS ─────────────────────────────────────────────
const announcements = express.Router();

announcements.get('/', async (req,res) => {
  try {
    const data = await Announcement.find({
      $or:[{ expiresAt:{ $gt:new Date() } },{ expiresAt:null }]
    }).sort({ createdAt:-1 }).populate('postedBy','name');
    res.json({ success:true, data });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

announcements.post('/', protect, authorize('admin','hod'), async (req,res) => {
  try {
    const data = await Announcement.create({ ...req.body, postedBy:req.user._id });
    const io = req.app.get('io');
    io.emit('new_announcement', data);
    res.status(201).json({ success:true, data });
  } catch(err) { res.status(400).json({ success:false, message:err.message }); }
});

announcements.delete('/:id', protect, authorize('admin','hod'), async (req,res) => {
  try {
    await Announcement.findByIdAndDelete(req.params.id);
    res.json({ success:true, message:'Deleted' });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

// ── FACULTY ───────────────────────────────────────────────────
const faculty = express.Router();

faculty.get('/', async (req,res) => {
  try {
    const data = await User.find({ role:{ $in:['faculty','hod'] } }).sort({ facultyId:1 });
    res.json({ success:true, data });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

faculty.post('/', protect, authorize('admin','hod'), async (req,res) => {
  try {
    req.body.role = req.body.role || 'faculty';
    const data = await User.create(req.body);
    res.status(201).json({ success:true, data:data.toPublic() });
  } catch(err) {
    if (err.code===11000) return res.status(400).json({ success:false, message:'Faculty ID already exists' });
    res.status(400).json({ success:false, message:err.message });
  }
});

faculty.put('/:id', protect, authorize('admin','hod'), async (req,res) => {
  try {
    const data = await User.findByIdAndUpdate(req.params.id, req.body, { new:true, runValidators:true });
    if (!data) return res.status(404).json({ success:false, message:'Faculty not found' });
    res.json({ success:true, data });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

faculty.delete('/:id', protect, authorize('admin'), async (req,res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.json({ success:true, message:'Faculty removed' });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

// ── BULK EMAIL ROUTE ──────────────────────────────────────────
const bulkEmail = express.Router();

bulkEmail.post('/', protect, authorize('admin','hod','faculty'), async (req,res) => {
  try {
    const { audience, subject, body } = req.body;
    const roleMap = { 'All Students':'student', 'All Faculty':'faculty', 'HOD':'hod' };
    const role = roleMap[audience] || 'student';
    const users = await User.find({ role }).select('email name');
    const emails = users.map(u => u.email);
    if (!emails.length) return res.status(400).json({ success:false, message:'No recipients found' });
    const result = await sendBulkEmail(emails, subject, body);
    res.json({ success:true, message:`Email queued for ${emails.length} recipients`, ...result });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

module.exports = { complaints, feedback, placements, internships, notifications, announcements, faculty, bulkEmail };

// ─── RESULTS ──────────────────────────────────────────────────
const express = require('express');
const results = express.Router();
const events  = express.Router();
const admissions = express.Router();
const alumni  = express.Router();

const { Result, Event, Admission, Alumni: AlumniModel, Notification, User } = require('../models');
const { protect, authorize } = require('../middleware/auth');
const { sendResultPublished, sendAdmissionReceived, sendAdmissionApproved, sendAdmissionRejected, sendEventNotification } = require('../utils/email');
const { v4: uuidv4 } = require('uuid');

// ── RESULTS ────────────────────────────────────────────────────
results.get('/me', protect, authorize('student'), async (req, res) => {
  try {
    const data = await Result.find({ student:req.user._id }).sort({ semester:1 });
    res.json({ success:true, data });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

results.get('/:studentId', protect, authorize('faculty','hod','admin'), async (req, res) => {
  try {
    const data = await Result.find({ student:req.params.studentId }).sort({ semester:1 });
    res.json({ success:true, data });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

results.post('/', protect, authorize('faculty','hod','admin'), async (req, res) => {
  try {
    const { studentId, semester, subjects } = req.body;
    // Calculate SGPA
    const totalCr = subjects.reduce((s,r) => s+r.credits, 0);
    const totalWt = subjects.reduce((s,r) => s+r.credits*r.gradePoints, 0);
    const sgpa    = +(totalWt/totalCr).toFixed(2);
    const result  = await Result.findOneAndUpdate(
      { student:studentId, semester },
      { student:studentId, semester, subjects, sgpa, publishedBy:req.user._id, result:sgpa>=5?'PASS':'FAIL' },
      { upsert:true, new:true }
    );
    const student = await User.findById(studentId);
    if (student) sendResultPublished(student.email, student.name, semester, sgpa).catch(()=>{});
    const io = req.app.get('io');
    io.to(`student_${studentId}`).emit('result_published', { semester, sgpa });
    res.json({ success:true, data:result });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

// ── EVENTS ─────────────────────────────────────────────────────
events.get('/', async (req, res) => {
  try {
    const { status, type } = req.query;
    const q = {};
    if (status) q.status = status;
    if (type)   q.type   = type;
    const data = await Event.find(q).sort({ date:-1 }).populate('createdBy','name');
    res.json({ success:true, data });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

events.post('/', protect, authorize('faculty','hod','admin'), async (req, res) => {
  try {
    const event = await Event.create({ ...req.body, createdBy:req.user._id });
    res.status(201).json({ success:true, data:event });
  } catch(err) { res.status(400).json({ success:false, message:err.message }); }
});

events.put('/:id/approve', protect, authorize('hod','admin'), async (req, res) => {
  try {
    const event = await Event.findByIdAndUpdate(
      req.params.id, { status:'approved', approvedBy:req.user._id }, { new:true }
    );
    if (!event) return res.status(404).json({ success:false, message:'Event not found' });
    // Notify all students
    const students = await User.find({ role:'student' }).limit(100);
    students.forEach(s => sendEventNotification(s.email, s.name, event).catch(()=>{}));
    res.json({ success:true, data:event });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

events.post('/:id/register', protect, authorize('student'), async (req, res) => {
  try {
    const event = await Event.findByIdAndUpdate(
      req.params.id,
      { $addToSet:{ registrations:req.user._id } },
      { new:true }
    );
    if (!event) return res.status(404).json({ success:false, message:'Event not found' });
    res.json({ success:true, message:'Registered!', count:event.registrations.length });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

events.delete('/:id', protect, authorize('hod','admin'), async (req, res) => {
  try {
    await Event.findByIdAndDelete(req.params.id);
    res.json({ success:true, message:'Event deleted' });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

// ── ADMISSIONS ─────────────────────────────────────────────────
admissions.get('/', protect, authorize('admin','hod','faculty'), async (req, res) => {
  try {
    const { status } = req.query;
    const q = status ? { status } : {};
    const data = await Admission.find(q).sort({ createdAt:-1 });
    res.json({ success:true, count:data.length, data });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

admissions.post('/', async (req, res) => {
  try {
    const applicationId = 'MTIET-' + new Date().getFullYear() + '-' + Math.floor(Math.random()*9000+1000);
    const app = await Admission.create({ ...req.body, applicationId });
    sendAdmissionReceived(app.email, app.name, applicationId).catch(()=>{});
    res.status(201).json({ success:true, applicationId, data:app });
  } catch(err) { res.status(400).json({ success:false, message:err.message }); }
});

admissions.put('/:id/approve', protect, authorize('hod','admin'), async (req, res) => {
  try {
    const { reportingDate, reportingTime } = req.body;
    const app = await Admission.findByIdAndUpdate(
      req.params.id,
      { status:'approved', reviewedBy:req.user._id, reportingDate, reportingTime },
      { new:true }
    );
    if (!app) return res.status(404).json({ success:false, message:'Application not found' });
    sendAdmissionApproved(app.email, app.name, reportingDate).catch(()=>{});
    res.json({ success:true, data:app });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

admissions.put('/:id/reject', protect, authorize('hod','admin'), async (req, res) => {
  try {
    const { reason } = req.body;
    const app = await Admission.findByIdAndUpdate(
      req.params.id,
      { status:'rejected', reviewedBy:req.user._id, remarks:reason },
      { new:true }
    );
    if (!app) return res.status(404).json({ success:false, message:'Application not found' });
    sendAdmissionRejected(app.email, app.name, reason).catch(()=>{});
    res.json({ success:true, data:app });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

// ── ALUMNI ─────────────────────────────────────────────────────
alumni.get('/', async (req, res) => {
  try {
    const { batch } = req.query;
    const q = batch ? { batch } : {};
    const data = await AlumniModel.find(q).sort({ batch:-1 });
    res.json({ success:true, data });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

alumni.post('/', protect, authorize('admin','hod'), async (req, res) => {
  try {
    const data = await AlumniModel.create(req.body);
    res.status(201).json({ success:true, data });
  } catch(err) { res.status(400).json({ success:false, message:err.message }); }
});

alumni.put('/:id', protect, authorize('admin','hod'), async (req, res) => {
  try {
    const data = await AlumniModel.findByIdAndUpdate(req.params.id, req.body, { new:true });
    if (!data) return res.status(404).json({ success:false, message:'Not found' });
    res.json({ success:true, data });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

alumni.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    await AlumniModel.findByIdAndDelete(req.params.id);
    res.json({ success:true, message:'Deleted' });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

module.exports = { results, events, admissions, alumni };

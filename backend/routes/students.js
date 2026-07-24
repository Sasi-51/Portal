const express = require('express');
const router  = express.Router();
const { User } = require('../models');
const { protect, authorize } = require('../middleware/auth');

// GET /api/students — list all students (admin/hod/faculty)
router.get('/', protect, authorize('admin','hod','faculty'), async (req, res) => {
  try {
    const { batch, section, search } = req.query;
    const query = { role:'student' };
    if (batch)   query.batch   = batch;
    if (section) query.section = section;
    if (search)  query.$or = [
      { name:{ $regex:search, $options:'i' } },
      { rollNumber:{ $regex:search, $options:'i' } }
    ];
    const students = await User.find(query).sort({ rollNumber:1 });
    res.json({ success:true, count:students.length, data:students });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

// GET /api/students/me — student's own profile
router.get('/me', protect, authorize('student'), (req, res) => {
  res.json({ success:true, data:req.user });
});

// GET /api/students/:id
router.get('/:id', protect, authorize('admin','hod','faculty'), async (req, res) => {
  try {
    const student = await User.findOne({ _id:req.params.id, role:'student' });
    if (!student) return res.status(404).json({ success:false, message:'Student not found' });
    res.json({ success:true, data:student });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

// POST /api/students — create student (admin/hod)
router.post('/', protect, authorize('admin','hod'), async (req, res) => {
  try {
    req.body.role = 'student';
    const student = await User.create(req.body);
    const io = req.app.get('io');
    io.to('admin_room').emit('student_added', student.toPublic());
    res.status(201).json({ success:true, data:student.toPublic() });
  } catch(err) {
    if (err.code===11000) return res.status(400).json({ success:false, message:'Roll number already exists' });
    res.status(400).json({ success:false, message:err.message });
  }
});

// PUT /api/students/:id — update (admin/hod)
router.put('/:id', protect, authorize('admin','hod'), async (req, res) => {
  try {
    const student = await User.findByIdAndUpdate(req.params.id, req.body, { new:true, runValidators:true });
    if (!student) return res.status(404).json({ success:false, message:'Student not found' });
    res.json({ success:true, data:student });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

// DELETE /api/students/:id (admin only)
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const student = await User.findOneAndDelete({ _id:req.params.id, role:'student' });
    if (!student) return res.status(404).json({ success:false, message:'Student not found' });
    res.json({ success:true, message:'Student removed' });
  } catch(err) { res.status(500).json({ success:false, message:err.message }); }
});

module.exports = router;

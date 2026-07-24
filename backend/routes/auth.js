const express = require('express');
const router  = express.Router();
const { User } = require('../models');
const { protect, authorize, loginLimiter } = require('../middleware/auth');
const { sendWelcomeEmail } = require('../utils/email');

const sendToken = (user, code, res) =>
  res.status(code).json({ success:true, token:user.getJWT(), user:user.toPublic() });

// POST /api/auth/login
router.post('/login', loginLimiter, async (req, res) => {
  try {
    const { loginId, password } = req.body;
    if (!loginId || !password)
      return res.status(400).json({ success:false, message:'Provide login ID and password' });

    const user = await User.findOne({
      $or:[{ email:loginId.toLowerCase() },{ rollNumber:loginId },{ facultyId:loginId }]
    }).select('+password');

    if (!user || !(await user.matchPassword(password)))
      return res.status(401).json({ success:false, message:'Invalid credentials' });

    user.lastLogin = new Date();
    await user.save({ validateBeforeSave:false });
    sendToken(user, 200, res);
  } catch(err) {
    res.status(500).json({ success:false, message:err.message });
  }
});

// POST /api/auth/register  (admin/hod only)
router.post('/register', protect, authorize('admin','hod'), async (req, res) => {
  try {
    const user = await User.create(req.body);
    sendWelcomeEmail(user.email, user.name, user.role, user.rollNumber||user.facultyId||user.email).catch(()=>{});
    sendToken(user, 201, res);
  } catch(err) {
    if (err.code===11000) return res.status(400).json({ success:false, message:'Email/ID already exists' });
    res.status(400).json({ success:false, message:err.message });
  }
});

// GET /api/auth/me
router.get('/me', protect, (req, res) => res.json({ success:true, user:req.user }));

// PUT /api/auth/updatepassword
router.put('/updatepassword', protect, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user.id).select('+password');
    if (!(await user.matchPassword(currentPassword)))
      return res.status(400).json({ success:false, message:'Current password incorrect' });
    user.password = newPassword;
    await user.save();
    sendToken(user, 200, res);
  } catch(err) {
    res.status(500).json({ success:false, message:err.message });
  }
});

// PUT /api/auth/updateprofile
router.put('/updateprofile', protect, async (req, res) => {
  try {
    const allowed = ['name','phone','address','skills','photo'];
    const updates = {};
    allowed.forEach(k => { if (req.body[k] !== undefined) updates[k] = req.body[k]; });
    const user = await User.findByIdAndUpdate(req.user.id, updates, { new:true, runValidators:true });
    res.json({ success:true, user });
  } catch(err) {
    res.status(500).json({ success:false, message:err.message });
  }
});

module.exports = router;

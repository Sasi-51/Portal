const jwt       = require('jsonwebtoken');
const rateLimit  = require('express-rate-limit');
const { User }   = require('../models');

exports.protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization?.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }
  if (!token) return res.status(401).json({ success:false, message:'Not authorised — please login' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id).select('-password');
    if (!req.user) return res.status(401).json({ success:false, message:'User no longer exists' });
    next();
  } catch {
    return res.status(401).json({ success:false, message:'Invalid token' });
  }
};

exports.authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role))
    return res.status(403).json({ success:false, message:`Role '${req.user.role}' not authorised` });
  next();
};

exports.loginLimiter = rateLimit({
  windowMs: 15*60*1000, max: 10,
  message: { success:false, message:'Too many login attempts — try after 15 min' }
});

exports.apiLimiter = rateLimit({
  windowMs: 60*1000, max: 200,
  message: { success:false, message:'Too many requests' }
});

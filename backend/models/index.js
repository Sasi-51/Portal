const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');
const jwt      = require('jsonwebtoken');

// ── USER ──────────────────────────────────────────────────────
const userSchema = new mongoose.Schema({
  name:        { type: String, required: true, trim: true },
  email:       { type: String, required: true, unique: true, lowercase: true },
  password:    { type: String, required: true, minlength: 6, select: false },
  role:        { type: String, enum: ['student','faculty','hod','admin'], required: true },
  // Student fields
  rollNumber:  { type: String, unique: true, sparse: true },
  batch:       { type: String },
  section:     { type: String },
  semester:    { type: Number, default: 1 },
  phone:       { type: String },
  dob:         { type: Date },
  gender:      { type: String },
  category:    { type: String },
  address:     { type: String },
  parentName:  { type: String },
  parentPhone: { type: String },
  skills:      [{ type: String }],
  cgpa:        { type: Number, default: 0 },
  // Faculty fields
  facultyId:   { type: String, unique: true, sparse: true },
  designation: { type: String },
  subject:     { type: String },
  experience:  { type: Number },
  publications:{ type: Number, default: 0 },
  // Shared
  photo:       { type: String, default: '' },
  status:      { type: String, enum: ['active','warning','inactive'], default: 'active' },
  lastLogin:   { type: Date },
}, { timestamps: true });

userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});
userSchema.methods.matchPassword = async function(pw) {
  return bcrypt.compare(pw, this.password);
};
userSchema.methods.getJWT = function() {
  return jwt.sign({ id: this._id, role: this.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE });
};
userSchema.methods.toPublic = function() {
  const o = this.toObject(); delete o.password; return o;
};

// ── ATTENDANCE ────────────────────────────────────────────────
const attendanceSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  faculty: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  subject: { type: String, required: true },
  date:    { type: Date, required: true },
  status:  { type: String, enum: ['present','absent','late'], default: 'absent' },
  batch:   String, section: String, qrToken: String,
}, { timestamps: true });
attendanceSchema.index({ student:1, subject:1, date:1 }, { unique: true });

// ── RESULT ────────────────────────────────────────────────────
const resultSchema = new mongoose.Schema({
  student:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  semester: { type: Number, required: true },
  batch:    String,
  subjects: [{
    name: String, code: String, credits: Number,
    marks: Number, grade: String, gradePoints: Number,
  }],
  sgpa: Number, cgpa: Number,
  result:      { type: String, enum: ['PASS','FAIL','DETAINED'], default: 'PASS' },
  publishedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });
resultSchema.index({ student:1, semester:1 }, { unique: true });

// ── EVENT ─────────────────────────────────────────────────────
const eventSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String, type: String,
  date:  { type: Date, required: true },
  venue: String, prize: String, image: String,
  status: { type: String, enum: ['draft','pending','approved','completed','cancelled'], default: 'pending' },
  createdBy:  { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  registrations: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  maxSeats: Number,
}, { timestamps: true });

// ── ADMISSION ─────────────────────────────────────────────────
const admissionSchema = new mongoose.Schema({
  applicationId: { type: String, unique: true },
  name: { type: String, required: true },
  email: { type: String, required: true },
  mobile: { type: String, required: true },
  dob: String, gender: String, category: String, aadhar: String,
  interMarks: String, tenthMarks: String, jeeRank: String,
  course: { type: String, default: 'B.Tech AI & DS' },
  address: String, city: String, state: String,
  parentName: String, parentPhone: String,
  documents: { sscMemo: String, interMemo: String, transferCert: String, aadharCard: String, photo: String },
  status: { type: String, enum: ['pending','under_review','approved','rejected'], default: 'pending' },
  reviewedBy:   { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reportingDate: Date, reportingTime: String, remarks: String,
}, { timestamps: true });

// ── NOTIFICATION ─────────────────────────────────────────────
const notificationSchema = new mongoose.Schema({
  recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  type: { type: String, default: 'general' },
  title: { type: String, required: true },
  message: { type: String, required: true },
  link: String, read: { type: Boolean, default: false },
  sentBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

// ── ALUMNI ───────────────────────────────────────────────────
const alumniSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: String, batch: { type: String, required: true },
  company: String, role: String, location: String,
  package: String, photo: String, linkedIn: String, story: String,
  verified: { type: Boolean, default: false },
}, { timestamps: true });

// ── COMPLAINT ────────────────────────────────────────────────
const complaintSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  department: { type: String, required: true },
  raisedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['pending','in-progress','resolved','closed'], default: 'pending' },
  resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  resolution: String,
}, { timestamps: true });

// ── FEEDBACK ─────────────────────────────────────────────────
const feedbackSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  subject: { type: String, required: true },
  faculty: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  rating:  { type: Number, required: true, min: 1, max: 5 },
  comment: String, semester: Number,
  isAnonymous: { type: Boolean, default: false },
}, { timestamps: true });

// ── PLACEMENT ────────────────────────────────────────────────
const placementSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  company: { type: String, required: true },
  role: { type: String, required: true },
  ctc: String, location: String,
  status: { type: String, enum: ['applied','selected','rejected','pending','joined'], default: 'pending' },
  offerDate: Date, joiningDate: Date, batch: String,
}, { timestamps: true });

// ── INTERNSHIP ───────────────────────────────────────────────
const internshipSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  company: { type: String, required: true },
  domain: String, startDate: Date, endDate: Date, stipend: String,
  status: { type: String, enum: ['ongoing','completed','discontinued'], default: 'ongoing' },
  offerLetter: String, completionCert: String,
  addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

// ── ANNOUNCEMENT ─────────────────────────────────────────────
const announcementSchema = new mongoose.Schema({
  title: { type: String, required: true },
  content: { type: String, required: true },
  type: { type: String, enum: ['general','urgent','exam','holiday','placement'], default: 'general' },
  audience: { type: String, enum: ['all','students','faculty','hod'], default: 'all' },
  postedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  expiresAt: Date,
}, { timestamps: true });

// ── QR SESSION ───────────────────────────────────────────────
const qrSessionSchema = new mongoose.Schema({
  token:   { type: String, required: true, unique: true },
  faculty: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  subject: { type: String, required: true },
  date:    { type: Date, default: Date.now },
  batch: String, section: String,
  scannedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  expiresAt: { type: Date, default: () => new Date(Date.now() + 2*60*60*1000) },
}, { timestamps: true });

module.exports = {
  User:         mongoose.model('User',         userSchema),
  Attendance:   mongoose.model('Attendance',   attendanceSchema),
  Result:       mongoose.model('Result',       resultSchema),
  Event:        mongoose.model('Event',        eventSchema),
  Admission:    mongoose.model('Admission',    admissionSchema),
  Notification: mongoose.model('Notification', notificationSchema),
  Alumni:       mongoose.model('Alumni',       alumniSchema),
  Complaint:    mongoose.model('Complaint',    complaintSchema),
  Feedback:     mongoose.model('Feedback',     feedbackSchema),
  Placement:    mongoose.model('Placement',    placementSchema),
  Internship:   mongoose.model('Internship',   internshipSchema),
  Announcement: mongoose.model('Announcement', announcementSchema),
  QRSession:    mongoose.model('QRSession',    qrSessionSchema),
};

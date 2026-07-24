require('dotenv').config();
const express    = require('express');
const http       = require('http');
const { Server } = require('socket.io');
const cors       = require('cors');
const helmet     = require('helmet');
const morgan     = require('morgan');
const path       = require('path');
const connectDB  = require('./config/db');

// ── Connect to MongoDB ────────────────────────────────────────
connectDB();

const app    = express();
const server = http.createServer(app);
const io     = new Server(server, {
  cors: { origin: process.env.CLIENT_URL || '*', methods: ['GET','POST'] }
});

// Make io available to routes
app.set('io', io);

// ── Middleware ────────────────────────────────────────────────
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: process.env.CLIENT_URL || '*', credentials: true }));
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ── Static files (serve frontend in production) ───────────────
app.use(express.static(path.join(__dirname, '../frontend')));

// ── Routes ───────────────────────────────────────────────────
app.use('/api/auth',          require('./routes/auth'));
app.use('/api/students',      require('./routes/students'));
app.use('/api/faculty',       require('./routes/faculty'));
app.use('/api/bulk-email',    require('./routes/_combined2').bulkEmail);
app.use('/api/attendance',    require('./routes/attendance'));
app.use('/api/results',       require('./routes/results'));
app.use('/api/events',        require('./routes/events'));
app.use('/api/admissions',    require('./routes/admissions'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/alumni',        require('./routes/alumni'));
app.use('/api/complaints',    require('./routes/complaints'));
app.use('/api/feedback',      require('./routes/feedback'));
app.use('/api/placements',    require('./routes/placements'));
app.use('/api/internships',   require('./routes/internships'));
app.use('/api/announcements', require('./routes/announcements'));

// ── Health check ──────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'MTIET Portal API running', time: new Date() });
});

// ── Serve frontend for all non-API routes ─────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// ── Error handler ─────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || 'Internal Server Error'
  });
});

// ── Socket.io real-time events ────────────────────────────────
io.on('connection', (socket) => {
  console.log('🔌 Client connected:', socket.id);

  socket.on('join_room', (room) => {
    socket.join(room);
    console.log(`Socket ${socket.id} joined room: ${room}`);
  });

  socket.on('leave_room', (room) => {
    socket.leave(room);
  });

  socket.on('disconnect', () => {
    console.log('🔌 Client disconnected:', socket.id);
  });
});

// ── Start server ──────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 MTIET Portal Server running on port ${PORT}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV}`);
  console.log(`🌐 Frontend URL: ${process.env.CLIENT_URL}`);
});

module.exports = { app, io };

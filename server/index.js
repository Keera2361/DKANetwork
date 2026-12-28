const http = require('http');
const path = require('path');
const express = require('express');
const cors = require('cors');
const { Server } = require('socket.io');
require('dotenv').config();

const connectDB = require('./db/config');
const { setupChatSocket } = require('./socket/chatSocket');

const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const userRoutes = require('./routes/userRoutes');
const postRoutes = require('./routes/postRoutes');
const announcementRoutes = require('./routes/announcementRoutes');
const assignmentRoutes = require('./routes/assignmentRoutes');
const messageRoutes = require('./routes/messageRoutes');
const notificationRoutes = require('./routes/notificationRoutes');

const app = express();
const server = http.createServer(app);

const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'https://dk-academic-network.netlify.app',
  ...((process.env.CLIENT_URL || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)),
];

const corsOptions = {
  origin(origin, callback) {
    // Allow non-browser clients and requests whose origin is in the allowlist.
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error(`Origin ${origin} is not allowed by CORS`));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  credentials: true,
};

const io = new Server(server, {
  cors: corsOptions,
});

app.set('io', io);
setupChatSocket(io);

connectDB();

app.use(express.json({ limit: '10mb' }));
app.use(cors(corsOptions));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const apiInfo = {
  status: 'ok',
  service: 'DKANetwork API',
  health: '/api/health',
};

// Render (and other hosting providers) may probe the root URL. Keep it useful
// instead of returning Express's default "Cannot GET /" response.
app.get('/', (_req, res) => {
  res.status(200).json(apiInfo);
});

app.get('/api', (_req, res) => {
  res.status(200).json(apiInfo);
});

app.get('/api/health', (_req, res) => {
  res.status(200).json(apiInfo);
});

app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/assignments', assignmentRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/notifications', notificationRoutes);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`DKANetwork Server running on port ${PORT}`));

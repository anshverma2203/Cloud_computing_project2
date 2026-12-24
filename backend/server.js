require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { PROBLEM_NUMBER } = require('./config');
const { initDb } = require('./db');
const authRoutes = require('./routes/auth');
const adviceRoutes = require('./routes/advice');

const app = express();
const PORT = process.env.PORT || 5000;

const allowedOrigins = [
  process.env.FRONTEND_URL,
  'http://localhost:5173',
  'http://127.0.0.1:5173',
].filter(Boolean);

app.use(
  cors({
    origin: function (origin, callback) {
      // Allow tools like curl/Postman (no Origin header) and configured frontend URLs
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
  })
);

app.use(express.json());

// Required health check endpoint
app.get('/health', (req, res) => {
  const commitRaw = process.env.RENDER_GIT_COMMIT || 'local00';
  res.json({
    roll_no: process.env.ROLL_NO || 'YOUR_ROLL_NO',
    problem: PROBLEM_NUMBER,
    commit: commitRaw.slice(0, 7),
  });
});

app.get('/', (req, res) => {
  res.json({
    name: 'CloudWise API',
    status: 'running',
    health: '/health',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/advice', adviceRoutes);

// Catch-all for unknown routes
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found.' });
});

// Basic error handler
app.use((err, req, res, next) => {
  console.error(err.message);
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON in request body.' });
  }
  return res.status(500).json({ error: 'Something went wrong on the server.' });
});

initDb()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`CloudWise backend listening on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });

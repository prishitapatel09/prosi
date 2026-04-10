const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const { rateLimiter } = require('./middleware/rateLimiter');
const requestId = require('./middleware/requestId');
const requestLogger = require('./middleware/requestLogger');
const errorHandler = require('./middleware/errorHandler');
const routes = require('./routes');
const ApiResponse = require('./utils/apiResponse');

const app = express();

// Security
app.use(helmet());
app.use(cors());
app.use(rateLimiter);

// Request ID (before logging so logs include it)
app.use(requestId);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use(requestLogger);

// Health checks
app.get('/api/v1/health', (req, res) => {
  ApiResponse.success(res, {
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

app.get('/api/v1/health/ready', async (req, res) => {
  const mongoose = require('mongoose');
  const dbReady = mongoose.connection.readyState === 1;
  const status = dbReady ? 200 : 503;
  res.status(status).json({
    success: dbReady,
    message: dbReady ? 'Ready' : 'Not ready',
    data: { database: dbReady ? 'connected' : 'disconnected' },
  });
});

// API routes
app.use('/api/v1', routes);

// 404
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// Error handler
app.use(errorHandler);

module.exports = app;

const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'DeFi Strategist AI Agent API is running',
    timestamp: new Date().toISOString()
  });
});

// API Routes
const dataRoutes = require('./api/routes/dataRoutes');
const aiRoutes = require('./api/routes/aiRoutes');
const executionRoutes = require('./api/routes/executionRoutes');
const agentRoutes = require('./api/routes/agentRoutes');

app.use('/api/data', dataRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/execute', executionRoutes);
app.use('/api/agent', agentRoutes);

// Test route
app.get('/api/test', (req, res) => {
  res.json({
    message: 'API is working!',
    environment: process.env.NODE_ENV
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: 'Something went wrong!',
    message: err.message
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: 'The requested endpoint does not exist'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`🌐 Health check: http://localhost:${PORT}/health`);
  console.log(`📝 Environment: ${process.env.NODE_ENV || 'development'}`);
});

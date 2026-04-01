import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import { errorHandler, notFound } from './middlewares/error.js';

// Load env vars
dotenv.config();

// Connect to database
connectDB();

// Initialize app
const app = express();

// Body parser
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Enable CORS
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));

// Favicon handler - prevent 404
app.get('/favicon.ico', (req, res) => res.status(204).end());

// API Routes
app.use('/api/auth', (await import('./routes/authRoutes.js')).default);
app.use('/api/users', (await import('./routes/userRoutes.js')).default);
app.use('/api/expenses', (await import('./routes/expenseRoutes.js')).default);
app.use('/api/settlements', (await import('./routes/settlementRoutes.js')).default);
app.use('/api/dashboard', (await import('./routes/dashboardRoutes.js')).default);

// Base API route - provides API information
app.get('/api', (req, res) => {
  res.json({
    success: true,
    message: 'Hostel Expense Tracker API',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      users: '/api/users',
      expenses: '/api/expenses',
      settlements: '/api/settlements',
      dashboard: '/api/dashboard',
      health: '/api/health'
    },
    timestamp: new Date().toISOString()
  });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    message: 'Server is running',
    timestamp: new Date().toISOString()
  });
});

// Error handling
app.use(notFound);
app.use(errorHandler);

// Start server
const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`
  🏠 Hostel Expense Tracker API
  ============================
  Server running on port ${PORT}
  Environment: ${process.env.NODE_ENV}
  API URL: http://localhost:${PORT}/api
  Health Check: http://localhost:${PORT}/api/health
  ============================
  `);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (err, promise) => {
  console.error(`Error: ${err.message}`);
  // Close server & exit process
  server.close(() => process.exit(1));
});

export default app;


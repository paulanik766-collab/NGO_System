/**
 * Express Server — NGO Management System (SE331 Group 04 Section C2)
 * Entry point for the backend API.
 */
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

// ─── Route imports ──────────────────────────────────────────────────────────────
const memberRoutes = require('./routes/memberRoutes');
const assignmentRoutes = require('./routes/assignmentRoutes');
const employeeRoutes = require('./routes/employeeRoutes');
const savingsRoutes = require('./routes/savingsRoutes');
const verificationRoutes = require('./routes/verificationRoutes');
const receiptRoutes = require('./routes/receiptRoutes');
const loanRoutes = require('./routes/loanRoutes');
const dueOverdueRoutes = require('./routes/dueOverdueRoutes');
const installmentRoutes = require('./routes/installmentRoutes');
const analyticsReportRoutes = require('./routes/analyticsReportRoutes');
const authRoutes = require('./routes/authRoutes');
const transactionRoutes = require('./routes/transactionRoutes');

const app = express();

// ─── Middleware ─────────────────────────────────────────────────────────────────
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static('uploads'));

// ─── Health check ───────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'NGO Management System API is running', timestamp: new Date() });
});

// ─── API Routes ─────────────────────────────────────────────────────────────────
// Member 1: Member Management
app.use('/api/members', memberRoutes);

// Member 1: Field Officer Assignments & field officer listing
app.use('/api', assignmentRoutes);

// Member 1 (Module 2): Savings Management (Accounts & Dedicated Ledger)
app.use('/api/savings', savingsRoutes);

// Member 3: Employee Management (Module 1)
app.use('/api/employees', employeeRoutes);

// Member 3 (Module 2): Installment Management (Repayment Schedules & Collections)
app.use('/api/installments', installmentRoutes);

// Member 2: Member Verification (Module 1)
app.use('/api/verifications', verificationRoutes);
app.use('/api/receipts', receiptRoutes);

// Member 2: Loan Management & Due/Overdue Management (Module 2)
app.use('/api/loans', loanRoutes);
app.use('/api/due-overdue', dueOverdueRoutes);

// Member 2: Dashboard & Reports (Module 3)
app.use('/api/reports', analyticsReportRoutes);

// Member 3 (Module 3): User Authentication & Role Management & Unified Transaction Management
app.use('/api/auth', authRoutes);
app.use('/api/transactions', transactionRoutes);


// ─── 404 handler ────────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});

// ─── Global error handler ────────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: 'Internal Server Error', error: err.message });
});

// ─── Start server ────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

const seedDefaultAdmin = async () => {
  try {
    const User = require('./models/User');
    const existingAdmin = await User.findOne({ email: 'admin@ngo.org' });
    if (!existingAdmin) {
      await User.create({
        name: 'System Admin',
        email: 'admin@ngo.org',
        password: 'password123',
        role: 'admin',
        phone: '01700000000',
        branch: 'Head Office',
        isActive: true,
      });
      console.log('Default Admin seeded: admin@ngo.org / password123');
    } else if (!existingAdmin.isActive) {
      existingAdmin.isActive = true;
      await existingAdmin.save();
    }
  } catch (err) {
    console.error('Admin seed error:', err.message);
  }
};

const startServer = async () => {
  await connectDB();
  await seedDefaultAdmin();
  app.listen(PORT, () => {
    console.log(`NGO Management API running on http://localhost:${PORT}`);
    console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  });
};

startServer();

module.exports = app; // Export for testing

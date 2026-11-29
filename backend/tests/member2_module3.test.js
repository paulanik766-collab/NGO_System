const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');
const express = require('express');

const Member = require('../src/models/Member');
const Loan = require('../src/models/Loan');
const analyticsReportRoutes = require('../src/routes/analyticsReportRoutes');

let mongoServer;
let app;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);

  app = express();
  app.use(express.json());
  app.use('/api/reports', analyticsReportRoutes);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

beforeEach(async () => {
  await Member.deleteMany({});
  await Loan.deleteMany({});
});

describe('Member 2 - Module 3: Dashboard & Reports API', () => {
  test('should return analytics summary with active loans, collections, and overdue amounts', async () => {
    const member = await Member.create({
      memberId: 'MEM-REP-01',
      fullName: 'Anisur Rahman',
      phone: '+8801711223344',
      address: 'Dhaka, Bangladesh',
      status: 'Active',
    });

    const pastDueDate = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);

    await Loan.create({
      loanId: 'LN-REP-01',
      member: member._id,
      principalAmount: 50000,
      interestRate: 10,
      termDuration: 5,
      termType: 'Monthly',
      totalInterest: 2500,
      totalPayable: 52500,
      installmentAmount: 10500,
      totalPaid: 21000,
      purpose: 'Agriculture',
      status: 'Disbursed',
      disbursedDate: new Date(),
      installments: [
        { installmentNumber: 1, dueDate: pastDueDate, amount: 10500, status: 'Paid', paidAmount: 10500 },
        { installmentNumber: 2, dueDate: pastDueDate, amount: 10500, status: 'Paid', paidAmount: 10500 },
        { installmentNumber: 3, dueDate: pastDueDate, amount: 10500, status: 'Unpaid' },
        { installmentNumber: 4, dueDate: new Date(Date.now() + 20 * 86400000), amount: 10500, status: 'Unpaid' },
        { installmentNumber: 5, dueDate: new Date(Date.now() + 50 * 86400000), amount: 10500, status: 'Unpaid' },
      ],
    });

    const res = await request(app).get('/api/reports/analytics');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.summary.activeLoansCount).toBe(1);
    expect(res.body.data.summary.totalLoanCollected).toBe(21000);
    expect(res.body.data.summary.totalOverdueAmount).toBe(10500);
    expect(res.body.data.summary.defaultersCount).toBe(1);
    expect(res.body.data.summary.recoveryRate).toBeGreaterThan(0);
    expect(Array.isArray(res.body.data.monthlyTrends)).toBe(true);
  });

  test('should return financial summary records for export and filtering', async () => {
    const member = await Member.create({
      memberId: 'MEM-REP-02',
      fullName: 'Fatema Begum',
      phone: '+8801811223355',
      address: 'Chittagong, Bangladesh',
      status: 'Active',
    });

    await Loan.create({
      loanId: 'LN-REP-02',
      member: member._id,
      principalAmount: 30000,
      interestRate: 12,
      termDuration: 6,
      termType: 'Monthly',
      totalInterest: 1800,
      totalPayable: 31800,
      installmentAmount: 5300,
      totalPaid: 10600,
      purpose: 'Dairy Farm',
      status: 'Disbursed',
      applicationDate: new Date(),
    });

    const res = await request(app).get('/api/reports/financial-summary');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.totals.totalLoans).toBe(1);
    expect(res.body.data.totals.totalPrincipal).toBe(30000);
    expect(res.body.data.records.length).toBe(1);
    expect(res.body.data.records[0].loanId).toBe('LN-REP-02');
  });

  test('should export financial summary as CSV download', async () => {
    const member = await Member.create({
      memberId: 'MEM-REP-03',
      fullName: 'Siddiqur Rahman',
      phone: '+8801911223366',
      address: 'Sylhet, Bangladesh',
      status: 'Active',
    });

    await Loan.create({
      loanId: 'LN-REP-03',
      member: member._id,
      principalAmount: 25000,
      interestRate: 10,
      termDuration: 5,
      termType: 'Monthly',
      totalInterest: 1250,
      totalPayable: 26250,
      installmentAmount: 5250,
      totalPaid: 5250,
      purpose: 'Handicraft',
      status: 'Disbursed',
      applicationDate: new Date(),
    });

    const res = await request(app).get('/api/reports/export-csv');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/csv/);
    expect(res.text).toContain('Loan ID,Member ID,Member Name');
    expect(res.text).toContain('LN-REP-03');
  });
});

const mongoose = require('mongoose');
const Loan = require('../models/Loan');
const InstallmentPayment = require('../models/InstallmentPayment');
const SavingsLedger = require('../models/SavingsLedger');
const Member = require('../models/Member');

const getDashboardAnalytics = async (req, res) => {
  try {
    const now = new Date();

    const [
      loans,
      installmentPayments,
      savingsTransactions,
      totalMembers,
      activeMembers
    ] = await Promise.all([
      Loan.find().populate('member', 'memberId fullName phone'),
      InstallmentPayment.find(),
      SavingsLedger.find(),
      Member.countDocuments(),
      Member.countDocuments({ status: 'Active' })
    ]);

    const activeLoans = loans.filter((l) => l.status === 'Disbursed');
    const pendingLoans = loans.filter((l) => l.status === 'Pending');
    const approvedLoans = loans.filter((l) => l.status === 'Approved');
    const closedLoans = loans.filter((l) => l.status === 'Closed');
    const rejectedLoans = loans.filter((l) => l.status === 'Rejected');

    const totalPrincipalDisbursed = activeLoans.reduce((sum, l) => sum + (l.principalAmount || 0), 0) +
      closedLoans.reduce((sum, l) => sum + (l.principalAmount || 0), 0);

    const totalPayableAmount = activeLoans.reduce((sum, l) => sum + (l.totalPayable || 0), 0);
    const totalLoanCollected = loans.reduce((sum, l) => sum + (l.totalPaid || 0), 0);

    let totalOverdueAmount = 0;
    let overdueInstallmentsCount = 0;
    const defaultersSet = new Set();

    activeLoans.forEach((loan) => {
      (loan.installments || []).forEach((inst) => {
        if (inst.status !== 'Paid' && new Date(inst.dueDate) < now) {
          totalOverdueAmount += inst.amount;
          overdueInstallmentsCount += 1;
          defaultersSet.add(loan.member?._id?.toString() || loan._id.toString());
        }
      });
    });

    const totalSavingsDeposits = savingsTransactions
      .filter((t) => t.type === 'Deposit')
      .reduce((sum, t) => sum + (t.amount || 0), 0);

    const totalSavingsWithdrawals = savingsTransactions
      .filter((t) => t.type === 'Withdrawal')
      .reduce((sum, t) => sum + (t.amount || 0), 0);

    const netSavingsBalance = totalSavingsDeposits - totalSavingsWithdrawals;

    const totalInstallmentCollections = installmentPayments.reduce(
      (sum, p) => sum + (p.amountCollected || p.amountPaid || 0),
      0
    );

    const grandTotalCollections = totalLoanCollected + totalSavingsDeposits;

    const recoveryRate = totalPayableAmount > 0
      ? Number(((totalLoanCollected / (totalLoanCollected + totalOverdueAmount)) * 100).toFixed(1))
      : 100;

    const monthlyTrendsMap = {};
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const key = `${months[d.getMonth()]} ${d.getFullYear()}`;
      monthlyTrendsMap[key] = {
        month: key,
        loanDisbursed: 0,
        collections: 0,
        savings: 0,
      };
    }

    loans.forEach((l) => {
      if (l.disbursedDate) {
        const d = new Date(l.disbursedDate);
        const key = `${months[d.getMonth()]} ${d.getFullYear()}`;
        if (monthlyTrendsMap[key]) {
          monthlyTrendsMap[key].loanDisbursed += l.principalAmount || 0;
        }
      }
    });

    installmentPayments.forEach((p) => {
      if (p.paymentDate || p.createdAt) {
        const d = new Date(p.paymentDate || p.createdAt);
        const key = `${months[d.getMonth()]} ${d.getFullYear()}`;
        if (monthlyTrendsMap[key]) {
          monthlyTrendsMap[key].collections += p.amountCollected || p.amountPaid || 0;
        }
      }
    });

    savingsTransactions.forEach((s) => {
      if (s.type === 'Deposit' && (s.transactionDate || s.createdAt)) {
        const d = new Date(s.transactionDate || s.createdAt);
        const key = `${months[d.getMonth()]} ${d.getFullYear()}`;
        if (monthlyTrendsMap[key]) {
          monthlyTrendsMap[key].savings += s.amount || 0;
        }
      }
    });

    const monthlyTrends = Object.values(monthlyTrendsMap);

    const loanPurposeMap = {};
    loans.forEach((l) => {
      const purpose = l.purpose || 'Other';
      loanPurposeMap[purpose] = (loanPurposeMap[purpose] || 0) + (l.principalAmount || 0);
    });

    const purposeBreakdown = Object.keys(loanPurposeMap).map((k) => ({
      purpose: k,
      amount: loanPurposeMap[k],
    }));

    res.json({
      success: true,
      data: {
        summary: {
          totalMembers,
          activeMembers,
          activeLoansCount: activeLoans.length,
          pendingLoansCount: pendingLoans.length,
          approvedLoansCount: approvedLoans.length,
          closedLoansCount: closedLoans.length,
          totalPrincipalDisbursed,
          totalPayableAmount,
          totalLoanCollected,
          totalOverdueAmount,
          overdueInstallmentsCount,
          defaultersCount: defaultersSet.size,
          totalSavingsDeposits,
          totalSavingsWithdrawals,
          netSavingsBalance,
          totalInstallmentCollections,
          grandTotalCollections,
          recoveryRate,
        },
        monthlyTrends,
        purposeBreakdown,
        loanStatusDistribution: {
          pending: pendingLoans.length,
          approved: approvedLoans.length,
          disbursed: activeLoans.length,
          closed: closedLoans.length,
          rejected: rejectedLoans.length,
        },
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to compile dashboard analytics', error: err.message });
  }
};

const getFinancialReport = async (req, res) => {
  try {
    const { startDate, endDate, reportType } = req.query;
    const now = new Date();

    const loans = await Loan.find().populate('member', 'memberId fullName phone address');

    let filteredLoans = loans;
    if (startDate) {
      filteredLoans = filteredLoans.filter((l) => new Date(l.createdAt) >= new Date(startDate));
    }
    if (endDate) {
      filteredLoans = filteredLoans.filter((l) => new Date(l.createdAt) <= new Date(endDate));
    }

    const loanRows = filteredLoans.map((l) => {
      let overdueAmount = 0;
      (l.installments || []).forEach((inst) => {
        if (inst.status !== 'Paid' && new Date(inst.dueDate) < now) {
          overdueAmount += inst.amount;
        }
      });

      return {
        loanId: l.loanId,
        memberId: l.member?.memberId || 'N/A',
        memberName: l.member?.fullName || 'N/A',
        phone: l.member?.phone || 'N/A',
        principal: l.principalAmount,
        interestRate: l.interestRate,
        totalPayable: l.totalPayable,
        totalPaid: l.totalPaid,
        outstanding: Math.max(0, l.totalPayable - l.totalPaid),
        overdue: overdueAmount,
        status: l.status,
        term: `${l.termDuration} ${l.termType}`,
        applicationDate: l.applicationDate ? new Date(l.applicationDate).toISOString().split('T')[0] : '',
        disbursedDate: l.disbursedDate ? new Date(l.disbursedDate).toISOString().split('T')[0] : '',
      };
    });

    const totalPrincipal = loanRows.reduce((sum, r) => sum + r.principal, 0);
    const totalPayable = loanRows.reduce((sum, r) => sum + r.totalPayable, 0);
    const totalCollected = loanRows.reduce((sum, r) => sum + r.totalPaid, 0);
    const totalOutstanding = loanRows.reduce((sum, r) => sum + r.outstanding, 0);
    const totalOverdue = loanRows.reduce((sum, r) => sum + r.overdue, 0);

    res.json({
      success: true,
      data: {
        generatedAt: new Date().toISOString(),
        filters: { startDate: startDate || null, endDate: endDate || null, reportType: reportType || 'all' },
        totals: {
          totalLoans: loanRows.length,
          totalPrincipal,
          totalPayable,
          totalCollected,
          totalOutstanding,
          totalOverdue,
        },
        records: loanRows,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to generate financial report', error: err.message });
  }
};

const exportFinancialReportCSV = async (req, res) => {
  try {
    const loans = await Loan.find().populate('member', 'memberId fullName phone');
    const now = new Date();

    const headers = [
      'Loan ID',
      'Member ID',
      'Member Name',
      'Phone',
      'Principal (BDT)',
      'Interest Rate (%)',
      'Total Payable (BDT)',
      'Total Collected (BDT)',
      'Outstanding (BDT)',
      'Overdue (BDT)',
      'Status',
      'Term',
      'Application Date',
    ];

    const rows = loans.map((l) => {
      let overdue = 0;
      (l.installments || []).forEach((inst) => {
        if (inst.status !== 'Paid' && new Date(inst.dueDate) < now) {
          overdue += inst.amount;
        }
      });

      return [
        l.loanId,
        `"${l.member?.memberId || ''}"`,
        `"${l.member?.fullName || ''}"`,
        `"${l.member?.phone || ''}"`,
        l.principalAmount,
        l.interestRate,
        l.totalPayable,
        l.totalPaid,
        Math.max(0, l.totalPayable - l.totalPaid),
        overdue,
        l.status,
        `"${l.termDuration} ${l.termType}"`,
        l.applicationDate ? new Date(l.applicationDate).toISOString().split('T')[0] : '',
      ].join(',');
    });

    const csvContent = [headers.join(','), ...rows].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="NGO_Financial_Report.csv"');
    res.status(200).send(csvContent);
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to export CSV report', error: err.message });
  }
};

module.exports = {
  getDashboardAnalytics,
  getFinancialReport,
  exportFinancialReportCSV,
};

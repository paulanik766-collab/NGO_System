const express = require('express');
const router = express.Router();
const {
  getDashboardAnalytics,
  getFinancialReport,
  exportFinancialReportCSV,
} = require('../controllers/analyticsReportController');

router.get('/analytics', getDashboardAnalytics);
router.get('/financial-summary', getFinancialReport);
router.get('/export-csv', exportFinancialReportCSV);

module.exports = router;

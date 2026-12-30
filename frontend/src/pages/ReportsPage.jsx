import React, { useState, useEffect } from 'react';
import { analyticsReportAPI } from '../services/api';
import { LoadingSpinner, Alert, Modal } from '../components/common/UIComponents';

const ReportsPage = () => {
  const [analytics, setAnalytics] = useState(null);
  const [financialData, setFinancialData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [alert, setAlert] = useState(null);

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [showCsvModal, setShowCsvModal] = useState(false);
  const [csvContent, setCsvContent] = useState('');
  const [isCsvLoading, setIsCsvLoading] = useState(false);

  const fetchReportsData = async () => {
    setIsLoading(true);
    try {
      const [analyticsRes, financialRes] = await Promise.all([
        analyticsReportAPI.getAnalytics(),
        analyticsReportAPI.getFinancialSummary({
          startDate: startDate || undefined,
          endDate: endDate || undefined,
        }),
      ]);

      setAnalytics(analyticsRes.data.data);
      setFinancialData(financialRes.data.data);
    } catch (err) {
      setAlert({
        type: 'error',
        message: err.response?.data?.message || 'Failed to load report analytics',
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchReportsData();
  }, []);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    fetchReportsData();
  };

  const handleViewCSV = async () => {
    setIsCsvLoading(true);
    setShowCsvModal(true);
    try {
      const res = await analyticsReportAPI.exportCSV();
      const textData =
        res.data instanceof Blob ? await res.data.text() : String(res.data || '');
      setCsvContent(textData);
    } catch (err) {
      setCsvContent('Error: Could not retrieve CSV data from server.');
    } finally {
      setIsCsvLoading(false);
    }
  };

  const filteredRecords = (financialData?.records || []).filter((r) => {
    if (!statusFilter) return true;
    return r.status === statusFilter;
  });

  const summary = analytics?.summary || {};
  const statusDist = analytics?.loanStatusDistribution || {};
  const purposeList = analytics?.purposeBreakdown || [];
  const trends = analytics?.monthlyTrends || [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Reports & Analytics</h1>
          <p>Visual analytics, active loan exposure, total collections, overdue tracking, and financial summaries</p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn btn-primary" onClick={handleViewCSV}>
            📄 View CSV Report
          </button>
        </div>
      </div>

      <div className="page-content">
        <Alert type={alert?.type} message={alert?.message} onClose={() => setAlert(null)} />

        {isLoading ? (
          <LoadingSpinner message="Compiling real-time financial analytics..." />
        ) : (
          <>
            <div className="stats-grid">
              <div className="stat-card" style={{ borderLeft: '4px solid #2563eb' }}>
                <div className="stat-icon">💵</div>
                <div className="stat-value" style={{ color: '#2563eb' }}>
                  {summary.activeLoansCount || 0}
                </div>
                <div className="stat-label">Active Disbursed Loans</div>
                <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px' }}>
                  Total Principal: ৳{(summary.totalPrincipalDisbursed || 0).toLocaleString()}
                </div>
              </div>

              <div className="stat-card" style={{ borderLeft: '4px solid #16a34a' }}>
                <div className="stat-icon">📥</div>
                <div className="stat-value" style={{ color: '#16a34a' }}>
                  ৳{(summary.grandTotalCollections || 0).toLocaleString()}
                </div>
                <div className="stat-label">Total Collections</div>
                <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px' }}>
                  Loan Repayments: ৳{(summary.totalLoanCollected || 0).toLocaleString()}
                </div>
              </div>

              <div className="stat-card" style={{ borderLeft: '4px solid #dc2626' }}>
                <div className="stat-icon">⚠️</div>
                <div className="stat-value" style={{ color: '#dc2626' }}>
                  ৳{(summary.totalOverdueAmount || 0).toLocaleString()}
                </div>
                <div className="stat-label">Total Overdue Amount</div>
                <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px' }}>
                  {summary.defaultersCount || 0} Defaulters ({summary.overdueInstallmentsCount || 0} installments)
                </div>
              </div>

              <div className="stat-card" style={{ borderLeft: '4px solid #0891b2' }}>
                <div className="stat-icon">📈</div>
                <div className="stat-value" style={{ color: '#0891b2' }}>
                  {summary.recoveryRate || 100}%
                </div>
                <div className="stat-label">Portfolio Recovery Rate</div>
                <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '4px' }}>
                  Net Savings: ৳{(summary.netSavingsBalance || 0).toLocaleString()}
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '16px', marginBottom: '24px' }}>
              <div className="card">
                <div className="card-header">
                  <h3>6-Month Financial Trends</h3>
                </div>
                <div className="card-body">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {trends.map((t, idx) => {
                      const maxVal = Math.max(...trends.map((item) => Math.max(item.loanDisbursed, item.collections, 1)));
                      const disPct = Math.min(100, Math.round((t.loanDisbursed / maxVal) * 100));
                      const colPct = Math.min(100, Math.round((t.collections / maxVal) * 100));

                      return (
                        <div key={idx} style={{ padding: '8px 0', borderBottom: '1px solid #f1f5f9' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px', fontSize: '0.85rem' }}>
                            <strong>{t.month}</strong>
                            <span>
                              Disbursed: ৳{(t.loanDisbursed || 0).toLocaleString()} | Collected: ৳{(t.collections || 0).toLocaleString()}
                            </span>
                          </div>
                          <div style={{ height: '8px', background: '#e2e8f0', borderRadius: '4px', overflow: 'hidden', display: 'flex' }}>
                            <div style={{ width: `${disPct}%`, background: '#2563eb' }} title={`Disbursed: ৳${t.loanDisbursed}`} />
                            <div style={{ width: `${colPct}%`, background: '#16a34a' }} title={`Collected: ৳${t.collections}`} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div style={{ display: 'flex', gap: '16px', marginTop: '12px', fontSize: '0.75rem', color: '#64748b' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <span style={{ width: '12px', height: '8px', background: '#2563eb', display: 'inline-block', borderRadius: '2px' }} />
                      Loan Disbursements
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <span style={{ width: '12px', height: '8px', background: '#16a34a', display: 'inline-block', borderRadius: '2px' }} />
                      Installment Collections
                    </div>
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="card-header">
                  <h3>Portfolio Breakdown</h3>
                </div>
                <div className="card-body">
                  <div style={{ marginBottom: '16px' }}>
                    <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '8px' }}>
                      Loan Status Distribution
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                        <span>Active (Disbursed)</span>
                        <strong style={{ color: '#2563eb' }}>{statusDist.disbursed || 0}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                        <span>Pending Review</span>
                        <strong style={{ color: '#d97706' }}>{statusDist.pending || 0}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                        <span>Approved (Pending Disburse)</span>
                        <strong style={{ color: '#0891b2' }}>{statusDist.approved || 0}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                        <span>Closed (Fully Repaid)</span>
                        <strong style={{ color: '#16a34a' }}>{statusDist.closed || 0}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                        <span>Rejected</span>
                        <strong style={{ color: '#dc2626' }}>{statusDist.rejected || 0}</strong>
                      </div>
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '8px' }}>
                      Top Purposes
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {purposeList.map((p, idx) => (
                        <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                          <span>{p.purpose}</span>
                          <strong>৳{(p.amount || 0).toLocaleString()}</strong>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="card">
              <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3>Financial Summary Ledger</h3>
                <form onSubmit={handleFilterSubmit} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <input
                    type="date"
                    className="form-control"
                    style={{ fontSize: '0.8rem', padding: '4px 8px' }}
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                  <span>to</span>
                  <input
                    type="date"
                    className="form-control"
                    style={{ fontSize: '0.8rem', padding: '4px 8px' }}
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                  <select
                    className="form-control"
                    style={{ fontSize: '0.8rem', padding: '4px 8px', width: '130px' }}
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="">All Statuses</option>
                    <option value="Disbursed">Disbursed</option>
                    <option value="Pending">Pending</option>
                    <option value="Approved">Approved</option>
                    <option value="Closed">Closed</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                  <button type="submit" className="btn btn-secondary" style={{ padding: '4px 10px', fontSize: '0.8rem' }}>
                    Filter
                  </button>
                  {(startDate || endDate || statusFilter) && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ padding: '4px 10px', fontSize: '0.8rem' }}
                      onClick={() => {
                        setStartDate('');
                        setEndDate('');
                        setStatusFilter('');
                        setTimeout(fetchReportsData, 0);
                      }}
                    >
                      Reset
                    </button>
                  )}
                </form>
              </div>

              <div className="card-body" style={{ padding: 0 }}>
                <div className="table-container">
                  <table>
                    <thead>
                      <tr>
                        <th>Loan ID</th>
                        <th>Member</th>
                        <th>Principal</th>
                        <th>Total Payable</th>
                        <th>Total Collected</th>
                        <th>Outstanding</th>
                        <th>Overdue Amount</th>
                        <th>Status</th>
                        <th>Term</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredRecords.length === 0 ? (
                        <tr>
                          <td colSpan="9" style={{ textAlign: 'center', padding: '24px', color: '#64748b' }}>
                            No financial records found matching criteria
                          </td>
                        </tr>
                      ) : (
                        filteredRecords.map((r, idx) => (
                          <tr key={idx}>
                            <td>
                              <strong>{r.loanId}</strong>
                            </td>
                            <td>
                              <div>{r.memberName}</div>
                              <small style={{ color: '#64748b' }}>{r.memberId}</small>
                            </td>
                            <td>৳{(r.principal || 0).toLocaleString()}</td>
                            <td>৳{(r.totalPayable || 0).toLocaleString()}</td>
                            <td style={{ color: '#16a34a', fontWeight: 600 }}>৳{(r.totalPaid ?? r.totalCollected ?? 0).toLocaleString()}</td>
                            <td style={{ color: '#dc2626', fontWeight: 600 }}>৳{(r.outstanding || 0).toLocaleString()}</td>
                            <td>
                              {(r.overdue || 0) > 0 ? (
                                <span style={{ color: '#dc2626', fontWeight: 700 }}>৳{(r.overdue || 0).toLocaleString()}</span>
                              ) : (
                                <span style={{ color: '#16a34a' }}>৳0</span>
                              )}
                            </td>
                            <td>
                              <span
                                className={`badge ${
                                  r.status === 'Disbursed'
                                    ? 'badge-active'
                                    : r.status === 'Closed'
                                    ? 'badge-inactive'
                                    : r.status === 'Pending'
                                    ? 'badge-pending'
                                    : r.status === 'Approved'
                                    ? 'badge-info'
                                    : 'badge-danger'
                                }`}
                              >
                                {r.status}
                              </span>
                            </td>
                            <td>{r.term}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {showCsvModal && (
        <Modal
          isOpen={showCsvModal}
          title="CSV Report Preview"
          onClose={() => setShowCsvModal(false)}
        >
          <div>
            <p style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: '12px' }}>
              Financial summary CSV report:
            </p>
            {isCsvLoading ? (
              <LoadingSpinner message="Generating CSV preview..." />
            ) : (
              <pre
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '6px',
                  padding: '12px',
                  fontSize: '0.75rem',
                  maxHeight: '350px',
                  overflowX: 'auto',
                  overflowY: 'auto',
                  whiteSpace: 'pre',
                  fontFamily: 'monospace',
                }}
              >
                {csvContent || 'No CSV data available.'}
              </pre>
            )}
            <div className="modal-footer" style={{ padding: '16px 0 0 0' }}>
              <button className="btn btn-secondary" onClick={() => setShowCsvModal(false)}>
                Close
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default ReportsPage;

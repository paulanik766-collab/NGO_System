import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Sidebar from './components/common/Sidebar';
import DashboardPage from './pages/DashboardPage';
import MembersPage from './pages/MembersPage';
import FieldOfficersPage from './pages/FieldOfficersPage';
import SavingsPage from './pages/SavingsPage';
import EmployeesPage from './pages/EmployeesPage';
import VerificationPage from './pages/VerificationPage';
import ReceiptsPage from './pages/ReceiptsPage';
import LoansPage from './pages/LoansPage';
import DueOverduePage from './pages/DueOverduePage';
import InstallmentsPage from './pages/InstallmentsPage';
import ReportsPage from './pages/ReportsPage';
import TransactionsPage from './pages/TransactionsPage';
import UsersPage from './pages/UsersPage';
import LoginPage from './pages/LoginPage';
import './styles/global.css';

function ProtectedLayout() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="main-content">
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/members" element={<MembersPage />} />
          <Route path="/field-officers" element={<FieldOfficersPage />} />
          <Route path="/savings" element={<SavingsPage />} />
          <Route path="/employees" element={<EmployeesPage />} />
          <Route path="/verification" element={<VerificationPage />} />
          <Route path="/receipts" element={<ReceiptsPage />} />
          <Route path="/loans" element={<LoansPage />} />
          <Route path="/due-overdue" element={<DueOverduePage />} />
          <Route path="/installments" element={<InstallmentsPage />} />
          <Route path="/transactions" element={<TransactionsPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/users" element={<UsersPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

function PublicLoginRoute() {
  const { isAuthenticated } = useAuth();
  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }
  return <LoginPage />;
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<PublicLoginRoute />} />
          <Route path="/*" element={<ProtectedLayout />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;

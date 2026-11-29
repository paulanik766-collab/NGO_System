import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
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
import './styles/global.css';

function App() {
  return (
    <BrowserRouter>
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
            <Route path="/reports" element={<ReportsPage />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}


export default App;

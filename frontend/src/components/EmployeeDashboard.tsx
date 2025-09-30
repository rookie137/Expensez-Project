import React, { useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import { useExpenseStore } from '../store/expenseStore';
import { useNavigate } from 'react-router-dom';
import './Dashboard.css';

const EmployeeDashboard: React.FC = () => {
  const { user, logout } = useAuthStore();
  const { expenses, loading, error, fetchExpenses } = useExpenseStore();
  const navigate = useNavigate();

  useEffect(() => {
    fetchExpenses();
  }, [fetchExpenses]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getStatusBadge = (status: string) => {
    const statusClass = status.toLowerCase();
    return <span className={`status-badge status-${statusClass}`}>{status}</span>;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatAmount = (amount: string, currency: string) => {
    return `${currency} ${parseFloat(amount).toFixed(2)}`;
  };

  const getRiskBadge = (fraudScore: number, riskLevel: string) => {
    const percentage = Math.round(fraudScore * 100);
    let badgeClass = 'risk-badge';
    let icon = '';
    
    switch (riskLevel) {
      case 'CRITICAL':
        badgeClass += ' risk-critical';
        icon = '🚨';
        break;
      case 'HIGH':
        badgeClass += ' risk-high';
        icon = '⚠️';
        break;
      case 'MEDIUM':
        badgeClass += ' risk-medium';
        icon = '⚡';
        break;
      case 'LOW':
        badgeClass += ' risk-low';
        icon = '🟡';
        break;
      default:
        badgeClass += ' risk-minimal';
        icon = '✅';
    }
    
    return (
      <div className={badgeClass} title={`Fraud Score: ${percentage}%`}>
        <span className="risk-icon">{icon}</span>
        <span className="risk-text">{riskLevel}</span>
        <span className="risk-percentage">{percentage}%</span>
      </div>
    );
  };

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div className="header-content">
          <div className="header-left">
            <h1>Employee Dashboard</h1>
            <p>Welcome back, {user?.first_name || user?.username}!</p>
          </div>
          <div className="header-right">
            <button 
              className="btn btn-primary"
              onClick={() => navigate('/submit-expense')}
            >
              Submit New Expense
            </button>
            <button className="btn btn-secondary" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="dashboard-main">
        <div className="dashboard-content">
          <div className="section-header">
            <h2>My Expenses</h2>
            <p>Track all your submitted expense claims</p>
          </div>

          {error && (
            <div className="error-message">
              {error}
            </div>
          )}

          {loading ? (
            <div className="loading-spinner">
              <div className="spinner"></div>
              <p>Loading expenses...</p>
            </div>
          ) : expenses.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📄</div>
              <h3>No expenses yet</h3>
              <p>You haven't submitted any expense claims yet.</p>
              <button 
                className="btn btn-primary"
                onClick={() => navigate('/submit-expense')}
              >
                Submit Your First Expense
              </button>
            </div>
          ) : (
            <div className="expenses-table-container">
              <table className="expenses-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Vendor</th>
                    <th>Amount</th>
                    <th>Risk Score</th>
                    <th>Description</th>
                    <th>Status</th>
                    <th>Receipt</th>
                  </tr>
                </thead>
                <tbody>
                  {expenses.map((expense) => (
                    <tr key={expense.id}>
                      <td>{formatDate(expense.created_at)}</td>
                      <td className="vendor-cell">{expense.vendor}</td>
                      <td className="amount-cell">
                        {formatAmount(expense.amount, expense.currency)}
                      </td>
                      <td className="risk-cell">
                        {getRiskBadge(expense.fraud_score || 0, expense.fraud_risk_level || 'MINIMAL')}
                      </td>
                      <td className="description-cell">
                        <div className="description-text">
                          {expense.description}
                        </div>
                      </td>
                      <td>{getStatusBadge(expense.status)}</td>
                      <td>
                        {expense.receipts.length > 0 ? (
                          <a 
                            href={`http://127.0.0.1:8000${expense.receipts[0].image}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="receipt-link"
                          >
                            View Receipt
                          </a>
                        ) : (
                          <span className="no-receipt">No receipt</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default EmployeeDashboard;

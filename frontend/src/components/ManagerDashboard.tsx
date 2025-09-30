import React, { useEffect, useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { useExpenseStore } from '../store/expenseStore';
import { useNavigate } from 'react-router-dom';
import './Dashboard.css';

const ManagerDashboard: React.FC = () => {
  const { user, logout } = useAuthStore();
  const { pendingExpenses, loading, error, fetchPendingExpenses, updateExpenseStatus } = useExpenseStore();
  const navigate = useNavigate();
  const [processingExpenseId, setProcessingExpenseId] = useState<number | null>(null);

  useEffect(() => {
    fetchPendingExpenses();
  }, [fetchPendingExpenses]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleStatusUpdate = async (expenseId: number, status: 'APPROVED' | 'REJECTED') => {
    setProcessingExpenseId(expenseId);
    try {
      await updateExpenseStatus(expenseId, status);
    } catch (err) {
      console.error('Failed to update expense status:', err);
    } finally {
      setProcessingExpenseId(null);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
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
            <h1>Manager Dashboard</h1>
            <p>Review and approve expense claims</p>
          </div>
          <div className="header-right">
            <span className="user-info">
              {user?.first_name || user?.username} (Manager)
            </span>
            <button className="btn btn-secondary" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="dashboard-main">
        <div className="dashboard-content">
          <div className="section-header">
            <h2>Pending Expense Approvals</h2>
            <p>Review and approve or reject employee expense claims</p>
          </div>

          {error && (
            <div className="error-message">
              {error}
            </div>
          )}

          {loading ? (
            <div className="loading-spinner">
              <div className="spinner"></div>
              <p>Loading pending expenses...</p>
            </div>
          ) : pendingExpenses.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">✅</div>
              <h3>No pending expenses</h3>
              <p>All expense claims have been reviewed. Great job!</p>
            </div>
          ) : (
            <div className="expenses-table-container">
              <table className="expenses-table">
                <thead>
                  <tr>
                    <th>Submitted</th>
                    <th>Employee</th>
                    <th>Vendor</th>
                    <th>Amount</th>
                    <th>Risk Score</th>
                    <th>Description</th>
                    <th>Receipt</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingExpenses.map((expense) => (
                    <tr key={expense.id}>
                      <td>{formatDate(expense.created_at)}</td>
                      <td className="employee-cell">
                        {expense.owner_name || 'Unknown'}
                      </td>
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
                      <td className="actions-cell">
                        <div className="action-buttons">
                          <button
                            className="btn btn-approve"
                            onClick={() => handleStatusUpdate(expense.id, 'APPROVED')}
                            disabled={processingExpenseId === expense.id}
                          >
                            {processingExpenseId === expense.id ? '...' : 'Approve'}
                          </button>
                          <button
                            className="btn btn-reject"
                            onClick={() => handleStatusUpdate(expense.id, 'REJECTED')}
                            disabled={processingExpenseId === expense.id}
                          >
                            {processingExpenseId === expense.id ? '...' : 'Reject'}
                          </button>
                        </div>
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

export default ManagerDashboard;

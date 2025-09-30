import React, { useState } from 'react';
import { useExpenseStore } from '../store/expenseStore';
import { useAuthStore } from '../store/authStore';
import { useNavigate } from 'react-router-dom';
import './ExpenseForm.css';

const ExpenseForm: React.FC = () => {
  const [formData, setFormData] = useState({
    amount: '',
    currency: 'USD',
    vendor: '',
    description: '',
  });
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { createExpense } = useExpenseStore();
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
      if (!allowedTypes.includes(file.type)) {
        setError('Please upload a valid image file (JPEG, PNG, or GIF)');
        return;
      }
      
      // Validate file size (5MB max)
      if (file.size > 5 * 1024 * 1024) {
        setError('File size must be less than 5MB');
        return;
      }
      
      setReceiptFile(file);
      setError('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const formDataToSubmit = new FormData();
      formDataToSubmit.append('amount', formData.amount);
      formDataToSubmit.append('currency', formData.currency);
      formDataToSubmit.append('vendor', formData.vendor);
      formDataToSubmit.append('description', formData.description);
      
      if (receiptFile) {
        formDataToSubmit.append('receipt_image', receiptFile);
      }

      await createExpense(formDataToSubmit);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to submit expense. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="expense-form-container">
      <header className="form-header">
        <div className="header-content">
          <div className="header-left">
            <button 
              className="back-button"
              onClick={() => navigate('/dashboard')}
            >
              ← Back to Dashboard
            </button>
            <h1>Submit New Expense</h1>
          </div>
          <div className="header-right">
            <span className="user-info">
              {user?.first_name || user?.username} ({user?.role})
            </span>
            <button className="btn btn-secondary" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="form-main">
        <div className="form-card">
          <form onSubmit={handleSubmit} className="expense-form">
            {error && (
              <div className="error-message">
                {error}
              </div>
            )}

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="vendor">Vendor *</label>
                <input
                  type="text"
                  id="vendor"
                  name="vendor"
                  value={formData.vendor}
                  onChange={handleInputChange}
                  required
                  disabled={loading}
                  placeholder="e.g., Uber, Starbucks, Amazon"
                />
              </div>

              <div className="form-group">
                <label htmlFor="amount">Amount *</label>
                <input
                  type="number"
                  id="amount"
                  name="amount"
                  value={formData.amount}
                  onChange={handleInputChange}
                  required
                  disabled={loading}
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                />
              </div>

              <div className="form-group">
                <label htmlFor="currency">Currency</label>
                <select
                  id="currency"
                  name="currency"
                  value={formData.currency}
                  onChange={handleInputChange}
                  disabled={loading}
                >
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                  <option value="INR">INR</option>
                  <option value="CAD">CAD</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="description">Description *</label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                required
                disabled={loading}
                rows={4}
                placeholder="Provide details about this expense..."
              />
            </div>

            <div className="form-group">
              <label htmlFor="receipt">Receipt Image</label>
              <div className="file-input-container">
                <input
                  type="file"
                  id="receipt"
                  accept="image/*"
                  onChange={handleFileChange}
                  disabled={loading}
                  className="file-input"
                />
                <div className="file-input-label">
                  {receiptFile ? (
                    <span className="file-selected">
                      📎 {receiptFile.name}
                    </span>
                  ) : (
                    <span className="file-placeholder">
                      📷 Choose receipt image (optional)
                    </span>
                  )}
                </div>
              </div>
              <small className="file-help">
                Supported formats: JPEG, PNG, GIF. Max size: 5MB
              </small>
            </div>

            <div className="form-actions">
              <button 
                type="button" 
                className="btn btn-secondary"
                onClick={() => navigate('/dashboard')}
                disabled={loading}
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="btn btn-primary"
                disabled={loading}
              >
                {loading ? 'Submitting...' : 'Submit Expense'}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
};

export default ExpenseForm;

import React, { useEffect, useState } from 'react';
import axios from 'axios';
import {
  ExclamationTriangleIcon,
  ShieldExclamationIcon,
  EyeIcon,
  CheckCircleIcon,
  XCircleIcon,
  FlagIcon,
} from '@heroicons/react/24/outline';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

interface FraudStats {
  total_flagged: number;
  pending_review: number;
  avg_fraud_score: number;
  top_risk_users: Array<{
    owner__username: string;
    risk_count: number;
  }>;
}

interface HighRiskExpense {
  id: number;
  vendor: string;
  amount: string;
  description: string;
  fraud_score: number;
  fraud_risk_level: string;
  owner_name: string;
  created_at: string;
  status: string;
  ai_suggestions: any;
}

interface FraudData {
  fraud_stats: FraudStats;
  high_risk_expenses: HighRiskExpense[];
}

const FraudDetectionDashboard: React.FC = () => {
  const [fraudData, setFraudData] = useState<FraudData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedExpense, setSelectedExpense] = useState<HighRiskExpense | null>(null);
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  useEffect(() => {
    loadFraudData();
  }, []);

  const loadFraudData = async () => {
    try {
      const response = await axios.get('/api/manager/fraud-detection/');
      setFraudData(response.data);
    } catch (error) {
      console.error('Failed to load fraud data:', error);
      toast.error('Failed to load fraud detection data');
    } finally {
      setLoading(false);
    }
  };

  const handleExpenseAction = async (expenseId: number, action: 'APPROVED' | 'REJECTED' | 'UNDER_REVIEW') => {
    setActionLoading(expenseId);
    try {
      await axios.patch(`/api/manager/expenses/${expenseId}/`, {
        status: action,
        comments: `Fraud review: ${action.toLowerCase()}`
      });
      
      toast.success(`Expense ${action.toLowerCase()} successfully`);
      loadFraudData(); // Refresh data
    } catch (error) {
      console.error('Failed to update expense:', error);
      toast.error('Failed to update expense status');
    } finally {
      setActionLoading(null);
    }
  };

  const getRiskColor = (riskLevel: string) => {
    switch (riskLevel.toLowerCase()) {
      case 'critical':
        return 'text-red-800 bg-red-100 border-red-300';
      case 'high':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'medium':
        return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'low':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      default:
        return 'text-green-600 bg-green-50 border-green-200';
    }
  };

  const getRiskIcon = (riskLevel: string) => {
    switch (riskLevel.toLowerCase()) {
      case 'critical':
        return <ShieldExclamationIcon className="h-5 w-5 text-red-600" />;
      case 'high':
        return <ExclamationTriangleIcon className="h-5 w-5 text-red-500" />;
      case 'medium':
        return <FlagIcon className="h-5 w-5 text-orange-500" />;
      default:
        return <EyeIcon className="h-5 w-5 text-yellow-500" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="loading-spinner"></div>
        <span className="ml-2 text-gray-600">Loading fraud detection data...</span>
      </div>
    );
  }

  if (!fraudData) {
    return (
      <div className="text-center py-12">
        <ShieldExclamationIcon className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-2 text-sm font-medium text-gray-900">No fraud data available</h3>
        <p className="mt-1 text-sm text-gray-500">
          Fraud detection data will appear here once expenses are analyzed.
        </p>
      </div>
    );
  }

  const { fraud_stats, high_risk_expenses } = fraudData;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Fraud Detection Dashboard</h1>
        <p className="text-gray-600">AI-powered expense fraud detection and risk analysis</p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="card">
          <div className="flex items-center">
            <div className="p-2 rounded-lg bg-red-100">
              <ExclamationTriangleIcon className="h-6 w-6 text-red-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Flagged</p>
              <p className="text-2xl font-bold text-gray-900">{fraud_stats.total_flagged}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="p-2 rounded-lg bg-yellow-100">
              <FlagIcon className="h-6 w-6 text-yellow-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Pending Review</p>
              <p className="text-2xl font-bold text-gray-900">{fraud_stats.pending_review}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="p-2 rounded-lg bg-blue-100">
              <ShieldExclamationIcon className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Avg Risk Score</p>
              <p className="text-2xl font-bold text-gray-900">
                {(fraud_stats.avg_fraud_score * 100).toFixed(1)}%
              </p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="p-2 rounded-lg bg-purple-100">
              <EyeIcon className="h-6 w-6 text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">High Risk Users</p>
              <p className="text-2xl font-bold text-gray-900">{fraud_stats.top_risk_users.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* High Risk Expenses */}
      <div className="card">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-lg font-medium text-gray-900">High Risk Expenses</h3>
          <button
            onClick={loadFraudData}
            className="btn-secondary text-sm"
          >
            Refresh
          </button>
        </div>

        {high_risk_expenses.length === 0 ? (
          <div className="text-center py-8">
            <CheckCircleIcon className="mx-auto h-12 w-12 text-green-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No high-risk expenses</h3>
            <p className="mt-1 text-sm text-gray-500">
              All expenses are within normal risk parameters.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 md:rounded-lg">
            <table className="min-w-full divide-y divide-gray-300">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Risk Level
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Employee
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Expense Details
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Risk Score
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {high_risk_expenses.map((expense) => (
                  <tr key={expense.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        {getRiskIcon(expense.fraud_risk_level)}
                        <span className={`ml-2 inline-flex px-2 py-1 text-xs font-medium rounded-full border ${getRiskColor(expense.fraud_risk_level)}`}>
                          {expense.fraud_risk_level}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{expense.owner_name}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">
                        <div className="font-medium">{expense.vendor}</div>
                        <div className="text-gray-500">${expense.amount}</div>
                        <div className="text-xs text-gray-400 mt-1 truncate max-w-xs">
                          {expense.description}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-1 bg-gray-200 rounded-full h-2 mr-2">
                          <div
                            className={`h-2 rounded-full ${
                              expense.fraud_score >= 0.8 ? 'bg-red-600' :
                              expense.fraud_score >= 0.6 ? 'bg-orange-500' :
                              expense.fraud_score >= 0.4 ? 'bg-yellow-500' : 'bg-green-500'
                            }`}
                            style={{ width: `${expense.fraud_score * 100}%` }}
                          ></div>
                        </div>
                        <span className="text-sm text-gray-600">
                          {(expense.fraud_score * 100).toFixed(0)}%
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {format(new Date(expense.created_at), 'MMM dd, yyyy')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                        expense.status === 'FLAGGED' ? 'bg-red-100 text-red-800' :
                        expense.status === 'UNDER_REVIEW' ? 'bg-yellow-100 text-yellow-800' :
                        expense.status === 'PENDING' ? 'bg-gray-100 text-gray-800' :
                        expense.status === 'APPROVED' ? 'bg-green-100 text-green-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {expense.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                      <button
                        onClick={() => setSelectedExpense(expense)}
                        className="text-blue-600 hover:text-blue-900"
                      >
                        <EyeIcon className="h-4 w-4" />
                      </button>
                      {expense.status !== 'APPROVED' && expense.status !== 'REJECTED' && (
                        <>
                          <button
                            onClick={() => handleExpenseAction(expense.id, 'APPROVED')}
                            disabled={actionLoading === expense.id}
                            className="text-green-600 hover:text-green-900 disabled:opacity-50"
                          >
                            <CheckCircleIcon className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleExpenseAction(expense.id, 'REJECTED')}
                            disabled={actionLoading === expense.id}
                            className="text-red-600 hover:text-red-900 disabled:opacity-50"
                          >
                            <XCircleIcon className="h-4 w-4" />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Top Risk Users */}
      {fraud_stats.top_risk_users.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Top Risk Users</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {fraud_stats.top_risk_users.map((user, index) => (
              <div key={index} className="p-4 bg-red-50 rounded-lg border border-red-200">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-red-900">{user.owner__username}</span>
                  <span className="text-sm text-red-600">{user.risk_count} flagged</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Expense Detail Modal */}
      {selectedExpense && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-11/12 md:w-3/4 lg:w-1/2 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-medium text-gray-900">Expense Details</h3>
                <button
                  onClick={() => setSelectedExpense(null)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <XCircleIcon className="h-6 w-6" />
                </button>
              </div>
              
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Vendor</label>
                    <p className="mt-1 text-sm text-gray-900">{selectedExpense.vendor}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Amount</label>
                    <p className="mt-1 text-sm text-gray-900">${selectedExpense.amount}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Employee</label>
                    <p className="mt-1 text-sm text-gray-900">{selectedExpense.owner_name}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Risk Score</label>
                    <p className="mt-1 text-sm text-gray-900">
                      {(selectedExpense.fraud_score * 100).toFixed(1)}%
                    </p>
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700">Description</label>
                  <p className="mt-1 text-sm text-gray-900">{selectedExpense.description}</p>
                </div>

                {selectedExpense.ai_suggestions && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700">AI Analysis</label>
                    <div className="mt-1 p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                      {selectedExpense.ai_suggestions.review_recommended && (
                        <p className="text-sm text-yellow-800">⚠️ Review recommended</p>
                      )}
                      {selectedExpense.ai_suggestions.urgent_review && (
                        <p className="text-sm text-red-800">🚨 Urgent review required</p>
                      )}
                      {selectedExpense.ai_suggestions.high_amount_notice && (
                        <p className="text-sm text-orange-800">💰 High amount expense</p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-6 flex justify-end space-x-3">
                <button
                  onClick={() => setSelectedExpense(null)}
                  className="btn-secondary"
                >
                  Close
                </button>
                {selectedExpense.status !== 'APPROVED' && selectedExpense.status !== 'REJECTED' && (
                  <>
                    <button
                      onClick={() => {
                        handleExpenseAction(selectedExpense.id, 'APPROVED');
                        setSelectedExpense(null);
                      }}
                      className="btn-success"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => {
                        handleExpenseAction(selectedExpense.id, 'REJECTED');
                        setSelectedExpense(null);
                      }}
                      className="btn-danger"
                    >
                      Reject
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FraudDetectionDashboard;

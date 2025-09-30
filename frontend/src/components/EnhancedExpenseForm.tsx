import React, { useState, useEffect, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { useExpenseStore } from '../store/expenseStore';
import { useAuthStore } from '../store/authStore';
import { useAIStore } from '../store/aiStore';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  CameraIcon,
  SparklesIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  XCircleIcon,
  ArrowLeftIcon,
  DocumentTextIcon
} from '@heroicons/react/24/outline';

interface FormData {
  amount: string;
  currency: string;
  vendor: string;
  description: string;
  business_purpose: string;
  project_code: string;
  location: string;
  expense_date: string;
  priority: string;
}

const EnhancedExpenseForm: React.FC = () => {
  const [formData, setFormData] = useState<FormData>({
    amount: '',
    currency: 'USD',
    vendor: '',
    description: '',
    business_purpose: '',
    project_code: '',
    location: '',
    expense_date: new Date().toISOString().split('T')[0],
    priority: 'MEDIUM'
  });
  
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);

  const { createExpense } = useExpenseStore();
  const { user, logout } = useAuthStore();
  const { 
    processReceiptOCR, 
    suggestCategory, 
    analyzeFraudRisk,
    ocrResult, 
    isProcessingOCR,
    suggestedCategory,
    categoryConfidence,
    fraudAnalysis,
    clearOCRResult,
    clearCategorySuggestion,
    clearFraudAnalysis
  } = useAIStore();
  const navigate = useNavigate();

  // Auto-suggest category when vendor or description changes
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (formData.vendor.trim() || formData.description.trim()) {
        suggestCategory(formData.vendor, formData.description);
      }
    }, 1000); // Debounce for 1 second

    return () => clearTimeout(timeoutId);
  }, [formData.vendor, formData.description, suggestCategory]);

  // Real-time fraud analysis
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (formData.vendor.trim() && formData.amount.trim() && formData.description.trim()) {
        analyzeFraudRisk(formData.vendor, formData.amount, formData.description);
      }
    }, 1500); // Debounce for 1.5 seconds

    return () => clearTimeout(timeoutId);
  }, [formData.vendor, formData.amount, formData.description, analyzeFraudRisk]);

  // Handle OCR results
  useEffect(() => {
    if (ocrResult && ocrResult.suggestions) {
      const suggestions = ocrResult.suggestions;
      
      setFormData(prev => ({
        ...prev,
        vendor: suggestions.vendor || prev.vendor,
        amount: suggestions.amount?.toString() || prev.amount,
      }));
      
      if (suggestions.vendor || suggestions.amount) {
        toast.success('Receipt data extracted successfully!');
      }
    }
  }, [ocrResult]);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (file) {
      setReceiptFile(file);
      processReceiptOCR(file);
      toast.loading('Processing receipt...', { id: 'ocr-processing' });
    }
  }, [processReceiptOCR]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.gif']
    },
    maxFiles: 1,
    maxSize: 5 * 1024 * 1024, // 5MB
    onDropRejected: (rejectedFiles) => {
      const error = rejectedFiles[0]?.errors[0];
      if (error?.code === 'file-too-large') {
        toast.error('File size must be less than 5MB');
      } else if (error?.code === 'file-invalid-type') {
        toast.error('Please upload a valid image file');
      }
    }
  });

  useEffect(() => {
    if (!isProcessingOCR) {
      toast.dismiss('ocr-processing');
    }
  }, [isProcessingOCR]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Cleanup function
  useEffect(() => {
    return () => {
      clearOCRResult();
      clearCategorySuggestion();
      clearFraudAnalysis();
    };
  }, [clearOCRResult, clearCategorySuggestion, clearFraudAnalysis]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const submitData = new FormData();
      Object.entries(formData).forEach(([key, value]) => {
        if (value) submitData.append(key, value);
      });
      
      if (receiptFile) {
        submitData.append('receipt_image', receiptFile);
      }

      await createExpense(submitData);
      toast.success('Expense submitted successfully!');
      
      // Clear AI data after successful submission
      clearOCRResult();
      clearCategorySuggestion();
      clearFraudAnalysis();
      
      navigate('/dashboard');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to submit expense');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const acceptSuggestion = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    toast.success(`Applied AI suggestion for ${field}`);
  };


  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate('/dashboard')}
                className="flex items-center text-gray-600 hover:text-gray-900 transition-colors"
              >
                <ArrowLeftIcon className="h-5 w-5 mr-2" />
                Back to Dashboard
              </button>
              <h1 className="text-2xl font-bold text-gradient">Submit New Expense</h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-600">
                {user?.first_name || user?.username} ({user?.role})
              </span>
              <button onClick={handleLogout} className="btn-secondary">
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Form */}
          <div className="lg:col-span-2">
            <div className="card">
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Basic Information */}
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Basic Information</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="vendor" className="block text-sm font-medium text-gray-700 mb-2">
                        Vendor *
                      </label>
                      <input
                        type="text"
                        id="vendor"
                        name="vendor"
                        value={formData.vendor}
                        onChange={handleInputChange}
                        required
                        disabled={loading}
                        className="input"
                        placeholder="e.g., Uber, Starbucks, Amazon"
                      />
                    </div>

                    <div>
                      <label htmlFor="amount" className="block text-sm font-medium text-gray-700 mb-2">
                        Amount *
                      </label>
                      <div className="relative">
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
                          className="input pr-16"
                          placeholder="0.00"
                        />
                        <select
                          name="currency"
                          value={formData.currency}
                          onChange={handleInputChange}
                          disabled={loading}
                          className="absolute right-2 top-2 border-0 bg-transparent text-sm focus:ring-0"
                        >
                          <option value="USD">USD</option>
                          <option value="EUR">EUR</option>
                          <option value="GBP">GBP</option>
                          <option value="INR">INR</option>
                          <option value="CAD">CAD</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="expense_date" className="block text-sm font-medium text-gray-700 mb-2">
                        Expense Date *
                      </label>
                      <input
                        type="date"
                        id="expense_date"
                        name="expense_date"
                        value={formData.expense_date}
                        onChange={handleInputChange}
                        required
                        disabled={loading}
                        className="input"
                      />
                    </div>

                    <div>
                      <label htmlFor="priority" className="block text-sm font-medium text-gray-700 mb-2">
                        Priority
                      </label>
                      <select
                        id="priority"
                        name="priority"
                        value={formData.priority}
                        onChange={handleInputChange}
                        disabled={loading}
                        className="input"
                      >
                        <option value="LOW">Low</option>
                        <option value="MEDIUM">Medium</option>
                        <option value="HIGH">High</option>
                        <option value="URGENT">Urgent</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-2">
                    Description *
                  </label>
                  <textarea
                    id="description"
                    name="description"
                    value={formData.description}
                    onChange={handleInputChange}
                    required
                    disabled={loading}
                    rows={3}
                    className="input"
                    placeholder="Provide details about this expense..."
                  />
                </div>

                {/* Additional Details */}
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Additional Details</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="business_purpose" className="block text-sm font-medium text-gray-700 mb-2">
                        Business Purpose
                      </label>
                      <input
                        type="text"
                        id="business_purpose"
                        name="business_purpose"
                        value={formData.business_purpose}
                        onChange={handleInputChange}
                        disabled={loading}
                        className="input"
                        placeholder="Business justification"
                      />
                    </div>

                    <div>
                      <label htmlFor="project_code" className="block text-sm font-medium text-gray-700 mb-2">
                        Project Code
                      </label>
                      <input
                        type="text"
                        id="project_code"
                        name="project_code"
                        value={formData.project_code}
                        onChange={handleInputChange}
                        disabled={loading}
                        className="input"
                        placeholder="e.g., PROJ-2024-001"
                      />
                    </div>

                    <div className="md:col-span-2">
                      <label htmlFor="location" className="block text-sm font-medium text-gray-700 mb-2">
                        Location
                      </label>
                      <input
                        type="text"
                        id="location"
                        name="location"
                        value={formData.location}
                        onChange={handleInputChange}
                        disabled={loading}
                        className="input"
                        placeholder="Where did this expense occur?"
                      />
                    </div>
                  </div>
                </div>

                {/* Receipt Upload */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Receipt Image
                  </label>
                  <div
                    {...getRootProps()}
                    className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
                      isDragActive
                        ? 'border-primary-400 bg-primary-50'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <input {...getInputProps()} />
                    {receiptFile ? (
                      <div className="flex items-center justify-center space-x-2">
                        <DocumentTextIcon className="h-8 w-8 text-green-500" />
                        <span className="text-sm text-gray-600">{receiptFile.name}</span>
                        {isProcessingOCR && (
                          <div className="loading-spinner"></div>
                        )}
                      </div>
                    ) : (
                      <div>
                        <CameraIcon className="mx-auto h-12 w-12 text-gray-400" />
                        <p className="mt-2 text-sm text-gray-600">
                          {isDragActive
                            ? 'Drop the receipt here...'
                            : 'Drag & drop a receipt image, or click to select'}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          Supports JPEG, PNG, GIF up to 5MB
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Form Actions */}
                <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() => navigate('/dashboard')}
                    disabled={loading}
                    className="btn-secondary"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="btn-primary"
                  >
                    {loading ? (
                      <div className="flex items-center">
                        <div className="loading-spinner mr-2"></div>
                        Submitting...
                      </div>
                    ) : (
                      'Submit Expense'
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* AI Suggestions Sidebar */}
          <div className="space-y-6">
            {/* AI Category Suggestion */}
            {suggestedCategory && categoryConfidence > 0.5 && (
              <div className="card">
                <div className="flex items-center mb-3">
                  <SparklesIcon className="h-5 w-5 text-primary-600 mr-2" />
                  <h3 className="text-lg font-medium text-gray-900">AI Suggestion</h3>
                </div>
                <div className="space-y-3">
                  <div className="p-3 bg-primary-50 rounded-lg border border-primary-200">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-primary-900">Category</span>
                      <span className="text-xs text-primary-600">
                        {(categoryConfidence * 100).toFixed(0)}% confidence
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-primary-800">{suggestedCategory}</span>
                      <button
                        type="button"
                        onClick={() => acceptSuggestion('category', suggestedCategory)}
                        className="text-xs btn-primary py-1 px-2"
                      >
                        Apply
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* OCR Results */}
            {ocrResult && ocrResult.suggestions && (
              <div className="card">
                <div className="flex items-center mb-3">
                  <DocumentTextIcon className="h-5 w-5 text-green-600 mr-2" />
                  <h3 className="text-lg font-medium text-gray-900">Receipt Data</h3>
                </div>
                <div className="space-y-2">
                  {ocrResult.suggestions.vendor && (
                    <div className="flex items-center justify-between p-2 bg-green-50 rounded border border-green-200">
                      <span className="text-sm text-green-800">
                        Vendor: {ocrResult.suggestions.vendor}
                      </span>
                      <button
                        type="button"
                        onClick={() => acceptSuggestion('vendor', ocrResult.suggestions.vendor)}
                        className="text-xs btn-success py-1 px-2"
                      >
                        Apply
                      </button>
                    </div>
                  )}
                  {ocrResult.suggestions.amount && (
                    <div className="flex items-center justify-between p-2 bg-green-50 rounded border border-green-200">
                      <span className="text-sm text-green-800">
                        Amount: ${ocrResult.suggestions.amount}
                      </span>
                      <button
                        type="button"
                        onClick={() => acceptSuggestion('amount', ocrResult.suggestions.amount.toString())}
                        className="text-xs btn-success py-1 px-2"
                      >
                        Apply
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* AI Fraud Risk Analysis */}
            {fraudAnalysis && (
              <div className="card">
                <div className="flex items-center mb-3">
                  {fraudAnalysis.riskLevel === 'CRITICAL' ? (
                    <XCircleIcon className="h-5 w-5 text-red-600 mr-2" />
                  ) : fraudAnalysis.riskLevel === 'HIGH' ? (
                    <ExclamationTriangleIcon className="h-5 w-5 text-orange-600 mr-2" />
                  ) : fraudAnalysis.riskLevel === 'MEDIUM' ? (
                    <ExclamationTriangleIcon className="h-5 w-5 text-yellow-600 mr-2" />
                  ) : (
                    <CheckCircleIcon className="h-5 w-5 text-green-600 mr-2" />
                  )}
                  <h3 className="text-lg font-medium text-gray-900">AI Risk Assessment</h3>
                </div>
                
                {/* Risk Score Display */}
                <div className={`p-3 rounded-lg border mb-3 ${
                  fraudAnalysis.riskLevel === 'CRITICAL' ? 'bg-red-50 border-red-200' :
                  fraudAnalysis.riskLevel === 'HIGH' ? 'bg-orange-50 border-orange-200' :
                  fraudAnalysis.riskLevel === 'MEDIUM' ? 'bg-yellow-50 border-yellow-200' :
                  fraudAnalysis.riskLevel === 'LOW' ? 'bg-blue-50 border-blue-200' :
                  'bg-green-50 border-green-200'
                }`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium">
                      {fraudAnalysis.riskLevel === 'CRITICAL' ? '🚨 CRITICAL Risk' :
                       fraudAnalysis.riskLevel === 'HIGH' ? '⚠️ HIGH Risk' :
                       fraudAnalysis.riskLevel === 'MEDIUM' ? '⚡ MEDIUM Risk' :
                       fraudAnalysis.riskLevel === 'LOW' ? '🟡 LOW Risk' :
                       '✅ MINIMAL Risk'}
                    </span>
                    <span className="text-xs font-bold">
                      {Math.round(fraudAnalysis.score * 100)}%
                    </span>
                  </div>
                  
                  {/* Risk Indicators */}
                  {fraudAnalysis.indicators.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-xs font-medium text-gray-700">Risk Factors:</p>
                      {fraudAnalysis.indicators.map((indicator, index) => (
                        <div key={index} className="text-xs text-gray-600">
                          • {indicator}
                        </div>
                      ))}
                    </div>
                  )}
                  
                  {/* Recommendations */}
                  {fraudAnalysis.recommendations.length > 0 && (
                    <div className="mt-2 space-y-1">
                      <p className="text-xs font-medium text-gray-700">Recommendations:</p>
                      {fraudAnalysis.recommendations.map((rec, index) => (
                        <div key={index} className="text-xs text-gray-600">
                          • {rec}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                
                {/* Status Message */}
                <div className="text-xs text-gray-500">
                  {fraudAnalysis.riskLevel === 'MINIMAL' || fraudAnalysis.riskLevel === 'LOW' ? 
                    '✅ Likely valid expense' : 
                    '⚠️ May require additional review'
                  }
                </div>
              </div>
            )}

            {/* Tips */}
            <div className="card">
              <h3 className="text-lg font-medium text-gray-900 mb-3">💡 Tips</h3>
              <ul className="text-sm text-gray-600 space-y-2">
                <li>• Upload clear receipt images for better OCR accuracy</li>
                <li>• Provide detailed descriptions for faster approval</li>
                <li>• Include business purpose for compliance</li>
                <li>• High-value expenses may require manager approval</li>
              </ul>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default EnhancedExpenseForm;

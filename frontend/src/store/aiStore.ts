import { create } from 'zustand';
import axios from 'axios';

interface AIState {
  // OCR Processing
  isProcessingOCR: boolean;
  ocrResult: any;
  
  // Category Suggestions
  suggestedCategory: string | null;
  categoryConfidence: number;
  
  // Fraud Detection
  fraudAnalysis: {
    score: number;
    riskLevel: string;
    indicators: string[];
    recommendations: string[];
  } | null;
  
  // Analytics
  analyticsData: any;
  isLoadingAnalytics: boolean;
  
  // Actions
  processReceiptOCR: (file: File) => Promise<void>;
  suggestCategory: (vendor: string, description: string) => Promise<void>;
  analyzeFraudRisk: (vendor: string, amount: string, description: string) => Promise<void>;
  loadAnalytics: () => Promise<void>;
  clearOCRResult: () => void;
  clearCategorySuggestion: () => void;
  clearFraudAnalysis: () => void;
}

export const useAIStore = create<AIState>((set) => ({
  // Initial state
  isProcessingOCR: false,
  ocrResult: null,
  suggestedCategory: null,
  categoryConfidence: 0,
  fraudAnalysis: null,
  analyticsData: null,
  isLoadingAnalytics: false,

  // Process receipt with OCR
  processReceiptOCR: async (file: File) => {
    set({ isProcessingOCR: true, ocrResult: null });
    
    try {
      const formData = new FormData();
      formData.append('image', file);
      
      const response = await axios.post('/api/ai/ocr-process/', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      
      set({ 
        ocrResult: response.data,
        isProcessingOCR: false 
      });
    } catch (error) {
      console.error('OCR processing failed:', error);
      set({ 
        isProcessingOCR: false,
        ocrResult: { error: 'OCR processing failed' }
      });
    }
  },

  // Get AI category suggestion
  suggestCategory: async (vendor: string, description: string) => {
    try {
      const response = await axios.post('/api/ai/suggest-category/', {
        vendor,
        description
      });
      
      set({
        suggestedCategory: response.data.suggested_category,
        categoryConfidence: response.data.confidence
      });
    } catch (error) {
      console.error('Category suggestion failed:', error);
      set({
        suggestedCategory: null,
        categoryConfidence: 0
      });
    }
  },

  // Load analytics data
  loadAnalytics: async () => {
    set({ isLoadingAnalytics: true });
    
    try {
      const response = await axios.get('/api/analytics/dashboard/');
      set({ 
        analyticsData: response.data,
        isLoadingAnalytics: false 
      });
    } catch (error) {
      console.error('Failed to load analytics:', error);
      set({ isLoadingAnalytics: false });
    }
  },

  // Clear OCR result
  clearOCRResult: () => {
    set({ ocrResult: null });
  },

  // Clear category suggestion
  clearCategorySuggestion: () => {
    set({ 
      suggestedCategory: null,
      categoryConfidence: 0 
    });
  },

  // Analyze fraud risk in real-time
  analyzeFraudRisk: async (vendor: string, amount: string, description: string) => {
    if (!vendor.trim() || !amount.trim()) return;
    
    try {
      // Simulate fraud analysis based on the same logic as backend
      const amountNum = parseFloat(amount);
      let score = 0;
      const indicators: string[] = [];
      
      // Round amounts are suspicious
      if (amountNum === Math.round(amountNum) && amountNum > 50) {
        indicators.push("Round amount over $50");
        score += 0.2;
      }
      
      // Very high amounts
      if (amountNum > 5000) {
        indicators.push("High amount expense");
        score += 0.3;
      }
      
      // Cash transactions
      if (vendor.toLowerCase().includes('cash')) {
        indicators.push("Cash transaction");
        score += 0.3;
      }
      
      // Generic vendors
      if (['generic', 'unknown', 'misc'].some(word => vendor.toLowerCase().includes(word))) {
        indicators.push("Generic vendor name");
        score += 0.4;
      }
      
      // Very short descriptions
      if (description.trim().length < 10) {
        indicators.push("Very short description");
        score += 0.15;
      }
      
      score = Math.min(score, 1.0);
      
      let riskLevel = 'MINIMAL';
      if (score >= 0.8) riskLevel = 'CRITICAL';
      else if (score >= 0.6) riskLevel = 'HIGH';
      else if (score >= 0.4) riskLevel = 'MEDIUM';
      else if (score >= 0.2) riskLevel = 'LOW';
      
      const recommendations: string[] = [];
      if (score >= 0.8) {
        recommendations.push("Immediate manual review required");
        recommendations.push("Request additional documentation");
      } else if (score >= 0.6) {
        recommendations.push("Enhanced review process recommended");
      } else if (score >= 0.4) {
        recommendations.push("Standard review with attention to flagged items");
      }
      
      set({
        fraudAnalysis: {
          score,
          riskLevel,
          indicators,
          recommendations
        }
      });
    } catch (error) {
      console.error('Failed to analyze fraud risk:', error);
    }
  },

  // Clear fraud analysis
  clearFraudAnalysis: () => {
    set({ fraudAnalysis: null });
  },
}));

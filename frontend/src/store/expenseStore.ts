import { create } from 'zustand';
import axios from 'axios';

export interface Expense {
  id: number;
  amount: string;
  currency: string;
  vendor: string;
  description: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  created_at: string;
  updated_at: string;
  owner_name: string;
  receipts: Array<{
    id: number;
    image: string;
    uploaded_at: string;
  }>;
  // AI-powered fields
  fraud_score?: number;
  fraud_risk_level?: 'MINIMAL' | 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  ai_confidence?: number;
  category_name?: string;
}

interface ExpenseState {
  expenses: Expense[];
  pendingExpenses: Expense[];
  loading: boolean;
  error: string | null;
  
  // Employee actions
  fetchExpenses: () => Promise<void>;
  createExpense: (expenseData: FormData) => Promise<void>;
  
  // Manager actions
  fetchPendingExpenses: () => Promise<void>;
  updateExpenseStatus: (expenseId: number, status: 'APPROVED' | 'REJECTED') => Promise<void>;
  
  // Utility
  clearError: () => void;
}

const API_BASE_URL = 'http://127.0.0.1:8000/api';

export const useExpenseStore = create<ExpenseState>((set) => ({
  expenses: [],
  pendingExpenses: [],
  loading: false,
  error: null,

  fetchExpenses: async () => {
    set({ loading: true, error: null });
    try {
      const response = await axios.get(`${API_BASE_URL}/expenses/`);
      set({ expenses: response.data, loading: false });
    } catch (error: any) {
      set({ 
        error: error.response?.data?.message || 'Failed to fetch expenses',
        loading: false 
      });
    }
  },

  createExpense: async (expenseData: FormData) => {
    set({ loading: true, error: null });
    try {
      const response = await axios.post(`${API_BASE_URL}/expenses/`, expenseData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      
      // Add the new expense to the list
      set(state => ({
        expenses: [response.data, ...state.expenses],
        loading: false
      }));
    } catch (error: any) {
      set({ 
        error: error.response?.data?.message || 'Failed to create expense',
        loading: false 
      });
      throw error;
    }
  },

  fetchPendingExpenses: async () => {
    set({ loading: true, error: null });
    try {
      const response = await axios.get(`${API_BASE_URL}/manager/pending-expenses/`);
      set({ pendingExpenses: response.data, loading: false });
    } catch (error: any) {
      set({ 
        error: error.response?.data?.message || 'Failed to fetch pending expenses',
        loading: false 
      });
    }
  },

  updateExpenseStatus: async (expenseId: number, status: 'APPROVED' | 'REJECTED') => {
    set({ loading: true, error: null });
    try {
      await axios.patch(`${API_BASE_URL}/manager/expenses/${expenseId}/`, { status });
      
      // Remove the expense from pending list
      set(state => ({
        pendingExpenses: state.pendingExpenses.filter(expense => expense.id !== expenseId),
        loading: false
      }));
    } catch (error: any) {
      set({ 
        error: error.response?.data?.message || 'Failed to update expense status',
        loading: false 
      });
      throw error;
    }
  },

  clearError: () => set({ error: null }),
}));

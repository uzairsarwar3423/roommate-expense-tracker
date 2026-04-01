import { create } from 'zustand';
import { api } from '../services/api.js';

export const useExpenseStore = create((set, get) => ({
  expenses: [],
  currentExpense: null,
  isLoading: false,
  error: null,
  pagination: {
    page: 1,
    limit: 20,
    total: 0,
    pages: 1
  },

  fetchExpenses: async (params = {}) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get('/expenses', { params });
      const data = response.data;
      
      if (Array.isArray(data)) {
        set({ expenses: data, isLoading: false });
      } else {
        set({ 
          expenses: data.expenses || data.data || [],
          pagination: data.pagination || get().pagination,
          isLoading: false 
        });
      }
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to fetch expenses';
      set({ error: message, isLoading: false });
      return { success: false, error: message };
    }
  },

  fetchExpense: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get(`/expenses/${id}`);
      set({ currentExpense: response.data, isLoading: false });
      return { success: true, data: response.data };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to fetch expense';
      set({ error: message, isLoading: false });
      return { success: false, error: message };
    }
  },

  createExpense: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.post('/expenses', data);
      
      // Handle response formats: { data: {...} } or {...} directly
      const expenseData = response.data?.data || response.data;
      
      console.log('=== EXPENSE CREATE SUCCESS ===');
      console.log('Response:', response.data);
      console.log('Expense data:', expenseData);
      
      set(state => ({
        expenses: [expenseData, ...state.expenses],
        isLoading: false
      }));
      return { success: true, data: expenseData };
    } catch (error) {
      // Handle validation errors more comprehensively
      const errorData = error.response?.data;
      let message = 'Failed to create expense';
      let validationErrors = null;
      
      if (errorData) {
        // Get the main message (may contain validation details)
        if (errorData.message) {
          message = errorData.message;
        }
        // If there's an errors array from express-validator, get all messages
        if (errorData.errors && Array.isArray(errorData.errors)) {
          validationErrors = errorData.errors;
          // Build a comprehensive message
          const errorMessages = errorData.errors.map(err => 
            `${err.path || err.param}: ${err.msg || err.message}`
          ).join('; ');
          message = `Validation Error: ${errorMessages}`;
        }
        // If it's a string directly
        if (typeof errorData === 'string') {
          message = errorData;
        }
      }
      
      // Log detailed error for debugging
      console.error('=== EXPENSE CREATE ERROR ===');
      console.error('Status:', error.response?.status);
      console.error('Message:', message);
      console.error('Full error data:', errorData);
      console.error('Request data:', data);
      console.error('=============================');
      
      set({ error: message, isLoading: false });
      return { success: false, error: errorData, validationErrors };
    }
  },

  updateExpense: async (id, data) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.put(`/expenses/${id}`, data);
      set(state => ({
        expenses: state.expenses.map(e => e._id === id ? response.data : e),
        currentExpense: response.data,
        isLoading: false
      }));
      return { success: true, data: response.data };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to update expense';
      set({ error: message, isLoading: false });
      return { success: false, error: message };
    }
  },

  deleteExpense: async (id) => {
    set({ isLoading: true, error: null });
    try {
      await api.delete(`/expenses/${id}`);
      set(state => ({
        expenses: state.expenses.filter(e => e._id !== id),
        isLoading: false
      }));
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to delete expense';
      set({ error: message, isLoading: false });
      return { success: false, error: message };
    }
  },

  getExpenseStats: async (params = {}) => {
    try {
      const response = await api.get('/expenses/stats', { params });
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: error.response?.data?.message };
    }
  },

  clearError: () => set({ error: null }),
  clearCurrentExpense: () => set({ currentExpense: null }),
}));


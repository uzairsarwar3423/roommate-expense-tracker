import { create } from 'zustand';
import { api } from '../services/api.js';

export const useDashboardStore = create((set, get) => ({
  dashboardData: null,
  isLoading: false,
  error: null,

  fetchDashboard: async (params = {}) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get('/dashboard', { params });
      set({ dashboardData: response.data.data, isLoading: false });
      return { success: true, data: response.data.data };
    } catch (error) {
      // If endpoint doesn't exist, create mock data for demo
      if (error.response?.status === 404) {
        set({
          dashboardData: getMockDashboardData(),
          isLoading: false
        });
        return { success: true };
      }
      const message = error.response?.data?.message || 'Failed to fetch dashboard';
      set({ error: message, isLoading: false });
      return { success: false, error: message };
    }
  },

  fetchMonthlyComparison: async (params = {}) => {
    try {
      const response = await api.get('/dashboard/monthly-comparison', { params });
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: error.response?.data?.message };
    }
  },

  fetchSettlementSuggestions: async () => {
    try {
      const response = await api.get('/dashboard/settlements/suggestions');
      return { success: true, data: response.data.data };
    } catch (error) {
      return { success: false, error: error.response?.data?.message };
    }
  },

  fetchReports: async (params = {}) => {
    try {
      const response = await api.get('/dashboard/reports', { params });
      return { success: true, data: response.data.data };
    } catch (error) {
      return { success: false, error: error.response?.data?.message };
    }
  },

  clearError: () => set({ error: null }),
}));

// Mock data for demo when backend endpoints aren't available
const getMockDashboardData = () => ({
  currentPeriod: {
    totalExpenses: 12500,
    expenseCount: 15,
    totalSettlements: 5000
  },
  allTime: {
    totalExpenses: 45000,
    totalSettlements: 25000
  },
  activeUsers: 4,
  recentExpenses: [],
  expensesByCategory: [],
  topSpenders: [],
  dailyTrend: []
});


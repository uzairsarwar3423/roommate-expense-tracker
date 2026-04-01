import { create } from 'zustand';
import { api } from '../services/api.js';

export const useSettlementStore = create((set, get) => ({
  settlements: [],
  balanceSheet: [],
  currentSettlement: null,
  isLoading: false,
  error: null,

  fetchSettlements: async (params = {}) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get('/settlements', { params });
      const data = response.data;
      
      if (Array.isArray(data)) {
        set({ settlements: data, isLoading: false });
      } else {
        set({ 
          settlements: data.settlements || data.data || [],
          balanceSheet: data.balanceSheet || [],
          isLoading: false 
        });
      }
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to fetch settlements';
      set({ error: message, isLoading: false });
      return { success: false, error: message };
    }
  },

  fetchBalanceSheet: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get('/settlements/balance');
      set({ balanceSheet: response.data, isLoading: false });
      return { success: true, data: response.data };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to fetch balance sheet';
      set({ error: message, isLoading: false });
      return { success: false, error: message };
    }
  },

  createSettlement: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.post('/settlements', data);
      
      // Handle different API response shapes: response.data.data vs response.data
      const newSettlement = response.data?.data || response.data;
      
      // Prevent duplicate settlements by checking if _id already exists
      set(state => {
        const existingIds = new Set(state.settlements.map(s => s._id));
        if (existingIds.has(newSettlement._id)) {
          // Settlement already exists, don't add duplicate
          return { ...state, isLoading: false };
        }
        return {
          ...state,
          settlements: [newSettlement, ...state.settlements],
          isLoading: false
        };
      });
      
      return { success: true, data: newSettlement };
    } catch (error) {
      const message = error.response?.data?.message || 
                     error.response?.data?.errors?.[0]?.msg ||
                     'Failed to create settlement';
      set({ error: message, isLoading: false });
      return { success: false, error: message };
    }
  },

  deleteSettlement: async (id) => {
    set({ isLoading: true, error: null });
    try {
      await api.delete(`/settlements/${id}`);
      set(state => ({
        settlements: state.settlements.filter(s => s._id !== id),
        isLoading: false
      }));
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to delete settlement';
      set({ error: message, isLoading: false });
      return { success: false, error: message };
    }
  },

  calculateBalances: async () => {
    try {
      const response = await api.get('/settlements/calculate');
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: error.response?.data?.message };
    }
  },

  clearError: () => set({ error: null }),
}));


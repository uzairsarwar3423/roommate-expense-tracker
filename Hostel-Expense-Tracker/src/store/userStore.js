import { create } from 'zustand';
import { api } from '../services/api.js';

export const useUserStore = create((set, get) => ({
  users: [],
  currentUser: null,
  isLoading: false,
  error: null,

  fetchUsers: async (params = {}) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get('/users', { params });
      // Handle response formats: { data: [...] } or { data: { users: [...] } }
      let users = response.data?.data;
      if (!users) {
        // Try response.data.users (pagination format)
        users = response.data?.users;
      }
      if (!users) {
        // Fallback to entire response (array format)
        users = response.data;
      }
      console.log('=== FETCH USERS ===');
      console.log('Response:', response.data);
      console.log('Users extracted:', users);
      set({ users: users || [], isLoading: false });
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to fetch users';
      console.error('=== FETCH USERS ERROR ===');
      console.error('Error:', error);
      set({ error: message, isLoading: false });
      return { success: false, error: message };
    }
  },

  fetchUser: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get(`/users/${id}`);
      set({ currentUser: response.data, isLoading: false });
      return { success: true, data: response.data };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to fetch user';
      set({ error: message, isLoading: false });
      return { success: false, error: message };
    }
  },

  createUser: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.post('/users', data);
      // Backend returns { success, message, data: user.toPublicJSON() }
      const newUser = response.data.data;
      set(state => ({
        users: [...state.users, newUser],
        isLoading: false
      }));
      return { success: true, data: newUser };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to create user';
      set({ error: message, isLoading: false });
      return { success: false, error: message };
    }
  },

  updateUser: async (id, data) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.put(`/users/${id}`, data);
      // Backend returns { success, data: user.toPublicJSON() }
      const updatedUser = response.data.data;
      set(state => ({
        users: state.users.map(u => u._id === id ? updatedUser : u),
        isLoading: false
      }));
      return { success: true, data: updatedUser };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to update user';
      set({ error: message, isLoading: false });
      return { success: false, error: message };
    }
  },

  deleteUser: async (id) => {
    set({ isLoading: true, error: null });
    try {
      await api.delete(`/users/${id}`);
      set(state => ({
        users: state.users.filter(u => u._id !== id),
        isLoading: false
      }));
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to delete user';
      set({ error: message, isLoading: false });
      return { success: false, error: message };
    }
  },

  toggleUserStatus: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.put(`/users/${id}/toggle-status`);
      set(state => ({
        users: state.users.map(u => u._id === id ? response.data : u),
        isLoading: false
      }));
      return { success: true, data: response.data };
    } catch (error) {
      const message = error.response?.data?.message || 'Failed to toggle status';
      set({ error: message, isLoading: false });
      return { success: false, error: message };
    }
  },

  clearError: () => set({ error: null }),
}));


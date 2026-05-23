import apiClient from './apiClient';
import { mockLoginAPI } from './mockData';
import type { User } from '../types';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export const authService = {
  login: async (payload: LoginPayload): Promise<LoginResponse> => {
    if (import.meta.env.VITE_USE_MOCK === 'true') {
      return mockLoginAPI(payload.email, payload.password);
    }

    const response = await apiClient.post('/auth/login', payload);
    return {
      token: response.access_token,
      user: response.user,
    };
  },
  register: async (payload: RegisterPayload): Promise<LoginResponse> => {
    // Nếu dùng mock, ta có thể tự fake hoặc bỏ qua vì đây là tính năng mới
    const response = await apiClient.post('/auth/register', payload);
    return {
      token: response.access_token,
      user: response.user,
    };
  },
};

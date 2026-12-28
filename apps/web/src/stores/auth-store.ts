'use client';

import { create } from 'zustand';
import type { AuthUserDto, ThemeMode } from '@negu/shared-types';
import { apiRequest } from '@/lib/api';

interface AuthState {
  user: AuthUserDto | null;
  loading: boolean;
  initialized: boolean;
  theme: ThemeMode;
  setUser: (user: AuthUserDto | null) => void;
  setTheme: (theme: ThemeMode) => void;
  fetchMe: () => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: false,
  initialized: false,
  theme: 'system',

  setUser: (user) => set({ user, initialized: true }),

  setTheme: (theme) => {
    set({ theme });
    if (typeof window !== 'undefined') {
      localStorage.setItem('negu_theme', theme);
      const isDark =
        theme === 'dark' ||
        (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      document.documentElement.classList.toggle('dark', isDark);
    }
  },

  fetchMe: async () => {
    set({ loading: true });
    try {
      const data = await apiRequest<{ user: AuthUserDto }>('/users/me');
      set({ user: data.user, loading: false, initialized: true });
    } catch {
      set({ user: null, loading: false, initialized: true });
    }
  },

  logout: async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' }, false);
    } catch {
      // clear local state regardless
    }
    set({ user: null });
  },
}));

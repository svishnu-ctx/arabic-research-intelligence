'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { User } from '@/types';
import { clearProjectCache } from '@/lib/client/project-cache';

interface AuthContextType {
  user: User | null;
  csrfToken: string | null;
  isLoading: boolean;
  login: (username?: string, password?: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

const STORAGE_KEY = 'mock_auth_user_session';

const DEFAULT_PROD_USER: User = {
  id: 'usr_student_01',
  username: 'student@alwaha.ac.ae',
  role: 'student',
  displayName: 'Maryam Al-Mazrouei (مريم المزروعي)',
  email: 'student@alwaha.ac.ae',
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(DEFAULT_PROD_USER);
  const [csrfToken, setCsrfToken] = useState<string | null>('mock-csrf-token-2026');
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const refreshSession = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data.authenticated && data.user) {
          if (typeof window !== 'undefined') {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(data.user));
          }
          setUser(data.user);
          setCsrfToken(data.csrfToken || 'mock-csrf-token-2026');
          return;
        }
      }

      if (typeof window !== 'undefined') {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored) as User;
          setUser(parsed);
          setCsrfToken('mock-csrf-token-2026');
          return;
        }
      }

      // If no stored session, fallback seamlessly to default demo user so no user is blocked
      setUser(DEFAULT_PROD_USER);
    } catch {
      setUser(DEFAULT_PROD_USER);
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const login = async (username: string = 'student1@gmail.com', password?: string) => {
    setIsLoading(true);

    const cleanUsername = username.trim() || 'student1@gmail.com';

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: cleanUsername,
          password: password !== undefined ? password : 'Student@123',
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.user) {
        if (typeof window !== 'undefined') {
          const prevRaw = localStorage.getItem(STORAGE_KEY);
          const prevEmail = prevRaw ? (JSON.parse(prevRaw)?.email as string | undefined) : undefined;
          if (
            data.user.email?.toLowerCase() === 'student21@gmail.com' ||
            (prevEmail && prevEmail.toLowerCase() !== data.user.email?.toLowerCase())
          ) {
            clearProjectCache();
          }
          localStorage.setItem(STORAGE_KEY, JSON.stringify(data.user));
        }
        setUser(data.user);
        setCsrfToken(data.csrfToken || 'mock-csrf-token-2026');
        setIsLoading(false);
        return { success: true };
      }

      setIsLoading(false);
      return {
        success: false,
        error: data.error || 'Invalid email or password.',
      };
    } catch {
      setIsLoading(false);
      return {
        success: false,
        error: 'Unable to reach authentication server. Please try again.',
      };
    }
  };

  const logout = async () => {
    try {
      if (typeof window !== 'undefined') {
        localStorage.removeItem(STORAGE_KEY);
        clearProjectCache();
      }
      await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    } finally {
      setUser(null);
      setCsrfToken(null);
      window.location.href = '/login';
    }
  };

  return (
    <AuthContext.Provider value={{ user, csrfToken, isLoading, login, logout, refreshSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

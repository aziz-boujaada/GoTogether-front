import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { AuthService } from './authService';
import { getAccessToken, registerUnauthorizedHandler, setAccessToken } from '../../lib/axios';
import { LoginRequest, RegisterRequest, User, UserRole } from '../../types/api';

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (payload: LoginRequest) => Promise<User>;
  register: (payload: RegisterRequest) => Promise<User>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  getDashboardPathForRole: (role: UserRole) => string;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function getDashboardPathForRole(role: UserRole): string {
  switch (role) {
    case 'DRIVER':
      return '/driver/dashboard';
    case 'PASSENGER':
      return '/passenger/dashboard';
    case 'ADMIN':
      return '/admin/dashboard';
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const navigate = useNavigate();

  const handleSessionExpired = useCallback(() => {
    setUser(null);
    setAccessToken(null);
    toast.error('Votre session a expiré. Veuillez vous reconnecter.');
    navigate('/login', { replace: true });
  }, [navigate]);

  useEffect(() => {
    registerUnauthorizedHandler(handleSessionExpired);
  }, [handleSessionExpired]);

  const refreshUser = useCallback(async () => {
    if (!getAccessToken()) {
      setUser(null);
      return;
    }
    setIsLoading(true);
    try {
      const me = await AuthService.me();
      setUser(me);
    } catch {
      setUser(null);
      setAccessToken(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = useCallback(async (payload: LoginRequest): Promise<User> => {
    setIsLoading(true);
    try {
      await AuthService.login(payload);
      const fullUser = await AuthService.me();
      setUser(fullUser);
      return fullUser;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const register = useCallback(async (payload: RegisterRequest): Promise<User> => {
    return AuthService.register(payload);
  }, []);

  const logout = useCallback(async () => {
    try {
      await AuthService.logout();
    } catch {
      // Ignore network failure on logout and clear local session
    } finally {
      setAccessToken(null);
      setUser(null);
      navigate('/', { replace: true });
    }
  }, [navigate]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      login,
      register,
      logout,
      refreshUser,
      getDashboardPathForRole,
    }),
    [user, isLoading, login, register, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth doit être utilisé à l’intérieur de AuthProvider');
  }
  return ctx;
}

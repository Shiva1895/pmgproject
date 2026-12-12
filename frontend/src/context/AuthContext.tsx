import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi, usersApi } from '@/services/endpoints';
import { tokenStorage } from '@/services/api';
import type { AuthResponse, RoleName, UserSummary } from '@/types';

interface AuthContextValue {
  user: UserSummary | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  primaryRole: RoleName | null;
  hasRole: (...roles: RoleName[]) => boolean;
  hasPermission: (permission: string) => boolean;
  login: (emailOrUsername: string, password: string) => Promise<UserSummary>;
  register: (payload: {
    firstName: string;
    lastName: string;
    email: string;
    username: string;
    password: string;
    accountType: 'CLIENT' | 'EMPLOYEE';
    designation?: string;
  }) => Promise<UserSummary>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const ROLE_PRIORITY: RoleName[] = [
  'CEO',
  'PROJECT_MANAGER',
  'TECHNICAL_ARCHITECT',
  'TEAM_LEADER',
  'TEAM_MEMBER',
  'CLIENT',
];

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserSummary | null>(() => tokenStorage.getUser<UserSummary>());
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(tokenStorage.getAccessToken()));

  const refreshUser = useCallback(async () => {
    const token = tokenStorage.getAccessToken();
    if (!token) {
      setUser(null);
      setIsLoading(false);
      return;
    }
    try {
      const me = await usersApi.me();
      tokenStorage.setUser(me);
      setUser(me);
    } catch {
      tokenStorage.clear();
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
    const onUnauthorized = () => {
      setUser(null);
      setIsLoading(false);
    };
    window.addEventListener('smarttask:unauthorized', onUnauthorized);
    return () => window.removeEventListener('smarttask:unauthorized', onUnauthorized);
  }, [refreshUser]);

  const applySession = (auth: AuthResponse): UserSummary => {
    tokenStorage.setSession(auth);
    setUser(auth.user);
    return auth.user;
  };

  const login = async (emailOrUsername: string, password: string) => {
    const auth = await authApi.login({ emailOrUsername, password });
    return applySession(auth);
  };

  const register = async (payload: {
    firstName: string;
    lastName: string;
    email: string;
    username: string;
    password: string;
    accountType: 'CLIENT' | 'EMPLOYEE';
    designation?: string;
  }) => {
    const auth = await authApi.register(payload);
    return applySession(auth);
  };

  const logout = async () => {
    try {
      await authApi.logout(tokenStorage.getRefreshToken());
    } catch {
      // Proceed with local cleanup even if server session already expired
    } finally {
      tokenStorage.clear();
      setUser(null);
    }
  };

  const primaryRole =
    user?.roles && user.roles.length > 0
      ? ROLE_PRIORITY.find((r) => user.roles.includes(r)) ?? user.roles[0]
      : null;

  const hasRole = (...roles: RoleName[]) => Boolean(user?.roles?.some((r) => roles.includes(r)));
  const hasPermission = (permission: string) => Boolean(user?.permissions?.includes(permission));

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        primaryRole,
        hasRole,
        hasPermission,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

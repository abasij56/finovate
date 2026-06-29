import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { authApi } from '../lib/api/auth.api';
import { setUnauthorizedHandler } from '../lib/api/client';
import { AuthUser, LoginPayload } from '../lib/api/types';
import { UserType } from '../types';

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // ignore logout errors
    } finally {
      setUser(null);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const me = await authApi.me();
      setUser(me);
    } catch {
      try {
        const refreshed = await authApi.refresh();
        setUser(refreshed.user);
      } catch {
        setUser(null);
      }
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
    });

    refreshUser().finally(() => setIsLoading(false));
  }, [refreshUser]);

  const login = useCallback(async (payload: LoginPayload) => {
    const result = await authApi.login(payload);
    setUser(result.user);
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: !!user,
      isLoading,
      login,
      logout,
      refreshUser,
    }),
    [user, isLoading, login, logout, refreshUser],
  );

  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}

export function userTypeFromRole(role: AuthUser['role']): UserType {
  if (role === 'INDIVIDUAL') return UserType.Individual;
  return UserType.Corporate;
}

export function accountTypeFromUserType(
  userType: UserType,
): 'CORPORATE' | 'INDIVIDUAL' | undefined {
  if (userType === UserType.Corporate) return 'CORPORATE';
  if (userType === UserType.Individual) return 'INDIVIDUAL';
  return undefined;
}

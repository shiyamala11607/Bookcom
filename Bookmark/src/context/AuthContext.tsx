import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  api,
  clearTokens,
  getStoredTokens,
  storeTokens,
} from '../api/client';
import type { User } from '../types/book';

type AuthModalMode = 'login' | 'register';

interface AuthContextValue {
  user: User | null;
  isAuthLoading: boolean;
  isAuthModalOpen: boolean;
  authModalMode: AuthModalMode;
  authPromptMessage: string | null;
  isAccountModalOpen: boolean;
  openAuthModal: (mode?: AuthModalMode, promptMessage?: string) => void;
  closeAuthModal: () => void;
  openAccountModal: () => void;
  closeAccountModal: () => void;
  login: (usernameOrEmail: string, password: string) => Promise<User>;
  register: (payload: {
    username: string;
    email: string;
    full_name: string;
    password: string;
  }) => Promise<User>;
  logout: () => void;
  updateProfile: (payload: {
    full_name?: string;
    password?: string;
  }) => Promise<User>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>('login');
  const [authPromptMessage, setAuthPromptMessage] = useState<string | null>(
    null
  );
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);

  useEffect(() => {
    const { accessToken } = getStoredTokens();
    if (!accessToken) {
      setIsAuthLoading(false);
      return;
    }

    api
      .getMe()
      .then((res) => {
        setUser(res.user);
      })
      .catch(() => {
        clearTokens();
        setUser(null);
      })
      .finally(() => {
        setIsAuthLoading(false);
      });
  }, []);

  const openAuthModal = useCallback(
    (mode: AuthModalMode = 'login', promptMessage?: string) => {
      setAuthModalMode(mode);
      setAuthPromptMessage(promptMessage ?? null);
      setIsAuthModalOpen(true);
    },
    []
  );

  const closeAuthModal = useCallback(() => {
    setIsAuthModalOpen(false);
    setAuthPromptMessage(null);
  }, []);

  const openAccountModal = useCallback(() => setIsAccountModalOpen(true), []);
  const closeAccountModal = useCallback(() => setIsAccountModalOpen(false), []);

  const login = useCallback(
    async (usernameOrEmail: string, password: string) => {
      const res = await api.login({ username: usernameOrEmail, password });
      storeTokens(res.access_token, res.refresh_token);
      setUser(res.user);
      setIsAuthModalOpen(false);
      setAuthPromptMessage(null);
      return res.user;
    },
    []
  );

  const register = useCallback(
    async (payload: {
      username: string;
      email: string;
      full_name: string;
      password: string;
    }) => {
      const res = await api.register(payload);
      storeTokens(res.access_token, res.refresh_token);
      setUser(res.user);
      setIsAuthModalOpen(false);
      setAuthPromptMessage(null);
      return res.user;
    },
    []
  );

  const logout = useCallback(() => {
    clearTokens();
    setUser(null);
    setIsAccountModalOpen(false);
  }, []);

  const updateProfile = useCallback(
    async (payload: { full_name?: string; password?: string }) => {
      const res = await api.patchMe(payload);
      setUser(res.user);
      return res.user;
    },
    []
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthLoading,
      isAuthModalOpen,
      authModalMode,
      authPromptMessage,
      isAccountModalOpen,
      openAuthModal,
      closeAuthModal,
      openAccountModal,
      closeAccountModal,
      login,
      register,
      logout,
      updateProfile,
    }),
    [
      user,
      isAuthLoading,
      isAuthModalOpen,
      authModalMode,
      authPromptMessage,
      isAccountModalOpen,
      openAuthModal,
      closeAuthModal,
      openAccountModal,
      closeAccountModal,
      login,
      register,
      logout,
      updateProfile,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}

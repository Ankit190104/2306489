import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { loginUser, registerUser, getProfile } from '../services/api';

interface User {
  id: string;
  name: string;
  email: string;
  rollNo: string;
  role: string;
}

interface AuthContextProps {
  user: User | null;
  token: string | null;
  externalToken: string | null;
  loading: boolean;
  login: (credentials: any) => Promise<void>;
  signup: (userData: any) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextProps | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [externalToken, setExternalToken] = useState<string | null>(localStorage.getItem('externalToken'));
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const initializeAuth = async () => {
      if (token) {
        try {
          const profileData = await getProfile();
          if (profileData.success) {
            setUser(profileData.data);
          } else {
            logout();
          }
        } catch (err) {
          logout();
        }
      }
      setLoading(false);
    };
    initializeAuth();
    // eslint-disable-next-line
  }, [token]);

  const login = async (credentials: any) => {
    setLoading(true);
    try {
      const data = await loginUser(credentials);
      if (data.success) {
        localStorage.setItem('token', data.token);
        if (data.externalToken) {
          localStorage.setItem('externalToken', data.externalToken);
          setExternalToken(data.externalToken);
        }
        setToken(data.token);
        setUser(data.user);
      }
    } finally {
      setLoading(false);
    }
  };

  const signup = async (userData: any) => {
    setLoading(true);
    try {
      await registerUser(userData);
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('externalToken');
    setToken(null);
    setExternalToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, externalToken, loading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

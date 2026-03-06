import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface User {
  user_id: string;
  email: string;
  name: string;
  picture?: string;
  role: string;
  company_name?: string;
  permissions?: any;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (sessionId: string) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);
const SESSION_TOKEN_KEY = '@satis_session_token';

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const backendUrl = Constants.expoConfig?.extra?.backendUrl || process.env.EXPO_PUBLIC_BACKEND_URL;

  const checkAuth = useCallback(async () => {
    try {
      console.log('[AuthContext] Checking auth...');
      
      // Try to get session token from storage
      const sessionToken = await AsyncStorage.getItem(SESSION_TOKEN_KEY);
      console.log('[AuthContext] Session token from storage:', sessionToken ? 'exists' : 'none');
      
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
      };
      
      // If we have a token, send it in Authorization header
      if (sessionToken) {
        headers['Authorization'] = `Bearer ${sessionToken}`;
      }
      
      const response = await fetch(`${backendUrl}/api/auth/me`, {
        method: 'GET',
        headers,
        credentials: 'include',
      });

      console.log('[AuthContext] Auth check response:', response.status);

      if (response.ok) {
        const userData = await response.json();
        console.log('[AuthContext] User authenticated:', userData.email);
        setUser(userData);
      } else {
        console.log('[AuthContext] No valid session');
        setUser(null);
        await AsyncStorage.removeItem(SESSION_TOKEN_KEY);
      }
    } catch (error) {
      console.error('[AuthContext] Auth check error:', error);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [backendUrl]);

  const login = async (sessionId: string) => {
    try {
      console.log('[AuthContext] Logging in with session_id...');
      
      const response = await fetch(`${backendUrl}/api/auth/session`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ session_id: sessionId }),
      });

      console.log('[AuthContext] Login response:', response.status);

      if (response.ok) {
        const userData = await response.json();
        console.log('[AuthContext] Login successful:', userData.email);
        
        // Try to extract session token from response
        // The backend sets it in cookie, but for web we might need to handle it differently
        const setCookieHeader = response.headers.get('set-cookie');
        if (setCookieHeader) {
          const match = setCookieHeader.match(/session_token=([^;]+)/);
          if (match) {
            const token = match[1];
            await AsyncStorage.setItem(SESSION_TOKEN_KEY, token);
            console.log('[AuthContext] Session token saved to storage');
          }
        }
        
        setUser(userData);
      } else {
        throw new Error('Login failed');
      }
    } catch (error) {
      console.error('[AuthContext] Login error:', error);
      throw error;
    }
  };

  const logout = async () => {
    try {
      console.log('[AuthContext] Logging out...');
      const sessionToken = await AsyncStorage.getItem(SESSION_TOKEN_KEY);
      
      const headers: HeadersInit = {
        'Content-Type': 'application/json',
      };
      
      if (sessionToken) {
        headers['Authorization'] = `Bearer ${sessionToken}`;
      }
      
      await fetch(`${backendUrl}/api/auth/logout`, {
        method: 'POST',
        headers,
        credentials: 'include',
      });
      
      setUser(null);
      await AsyncStorage.removeItem(SESSION_TOKEN_KEY);
      console.log('[AuthContext] Logout complete');
    } catch (error) {
      console.error('[AuthContext] Logout error:', error);
    }
  };

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, checkAuth }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import Constants from 'expo-constants';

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
  sessionToken: string | null;
  login: (sessionId: string) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionToken, setSessionToken] = useState<string | null>(null);

  const backendUrl = Constants.expoConfig?.extra?.backendUrl || process.env.EXPO_PUBLIC_BACKEND_URL;

  const checkAuth = useCallback(async () => {
    try {
      console.log('[AuthContext] Checking auth, token:', sessionToken ? 'exists' : 'none');
      
      if (!sessionToken) {
        console.log('[AuthContext] No session token, skipping check');
        setUser(null);
        setLoading(false);
        return;
      }
      
      const response = await fetch(`${backendUrl}/api/auth/me`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${sessionToken}`,
        },
        credentials: 'include',
      });

      console.log('[AuthContext] Auth check response:', response.status);

      if (response.ok) {
        const userData = await response.json();
        console.log('[AuthContext] User authenticated:', userData.email);
        setUser(userData);
      } else {
        console.log('[AuthContext] Auth failed, clearing token');
        setUser(null);
        setSessionToken(null);
      }
    } catch (error) {
      console.error('[AuthContext] Auth check error:', error);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [backendUrl, sessionToken]);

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
        console.log('[AuthContext] Session token received:', userData.session_token ? 'yes' : 'no');
        
        // Extract session_token from response
        if (userData.session_token) {
          setSessionToken(userData.session_token);
          // Remove session_token from user object before setting
          const { session_token, ...userWithoutToken } = userData;
          setUser(userWithoutToken);
        } else {
          setUser(userData);
        }
      } else {
        const errorText = await response.text();
        console.error('[AuthContext] Login failed:', errorText);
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
      
      if (sessionToken) {
        await fetch(`${backendUrl}/api/auth/logout`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${sessionToken}`,
          },
          credentials: 'include',
        });
      }
      
      setUser(null);
      setSessionToken(null);
      console.log('[AuthContext] Logout complete');
    } catch (error) {
      console.error('[AuthContext] Logout error:', error);
    }
  };

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  return (
    <AuthContext.Provider value={{ user, loading, sessionToken, login, logout, checkAuth }}>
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

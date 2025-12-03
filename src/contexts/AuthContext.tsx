import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
import { storage } from '../utils/storage';
import { api } from '../utils/api';

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<{ success: boolean; message: string }>;
  signup: (username: string, email: string, password: string) => Promise<{ success: boolean; message: string }>;
  logout: () => void;
  isAdmin: boolean;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const currentUser = storage.getCurrentUser();
    if (currentUser) {
      // Refresh user data from server
      api.getUser(currentUser.id)
        .then(freshUser => {
          setUser(freshUser);
          storage.setCurrentUser(freshUser);
        })
        .catch(error => {
          console.error('Error refreshing user:', error);
          setUser(currentUser); // Fallback to cached user
        })
        .finally(() => setIsLoading(false));
    } else {
      setIsLoading(false);
    }
  }, []);

  const login = async (email: string, password: string) => {
    try {
      const response = await api.login(email, password);
      
      if (response.success && response.user) {
        setUser(response.user);
        storage.setCurrentUser(response.user);
        return { success: true, message: response.message };
      }

      return { success: false, message: response.message };
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, message: error instanceof Error ? error.message : 'Login failed' };
    }
  };

  const signup = async (username: string, email: string, password: string) => {
    try {
      const response = await api.signup(username, email, password);
      
      if (response.success && response.user) {
        setUser(response.user);
        storage.setCurrentUser(response.user);
        return { success: true, message: response.message };
      }

      return { success: false, message: response.message };
    } catch (error) {
      console.error('Signup error:', error);
      return { success: false, message: error instanceof Error ? error.message : 'Signup failed' };
    }
  };

  const logout = () => {
    setUser(null);
    storage.setCurrentUser(null);
  };

  const refreshUser = async () => {
    if (user) {
      try {
        const freshUser = await api.getUser(user.id);
        setUser(freshUser);
        storage.setCurrentUser(freshUser);
      } catch (error) {
        console.error('Error refreshing user:', error);
      }
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ 
      user, 
      login, 
      signup, 
      logout, 
      isAdmin: user?.role === 'admin',
      refreshUser,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}

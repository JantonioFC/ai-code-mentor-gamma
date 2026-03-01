import React, { createContext, useContext, useState, ReactNode } from 'react';

export interface User {
  id: string;
  email: string;
  user_metadata: {
    full_name: string;
    avatar_url: string;
  };
  role: string;
  aud: string;
}

export interface Session {
  user: User;
  access_token: string;
}

export interface AuthContextType {
  user: User | null;
  loading: boolean;
  session: Session | null;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const DEMO_USER: User = {
  id: '00000000-0000-0000-0000-000000000000',
  email: 'demo@aicodementor.com',
  user_metadata: {
    full_name: 'Estudiante Demo',
    avatar_url: 'https://ui-avatars.com/api/?name=Estudiante+Demo'
  },
  role: 'authenticated',
  aud: 'authenticated'
};

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(DEMO_USER);
  const [loading, setLoading] = useState<boolean>(false);

  const value: AuthContextType = {
    user,
    loading,
    session: {
      user: DEMO_USER,
      access_token: 'mock-local-token'
    },
    signInWithGoogle: async () => {}, // No-op
    signOut: async () => {
      // In local mode, sign out just reloads or ignores
      if (typeof window !== 'undefined') {
        window.location.reload();
      }
    }
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

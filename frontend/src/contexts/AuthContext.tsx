import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { authAPI } from "@/lib/api";

interface User {
  phone: string;
  role: "RETAILER" | "CUSTOMER";
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (phone: string, password: string) => Promise<User>;
  register: (phone: string, password: string, role: "RETAILER" | "CUSTOMER") => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedToken = localStorage.getItem("pantrypal_token");
    const savedUser = localStorage.getItem("pantrypal_user");
    if (savedToken && savedUser) {
      setToken(savedToken);
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  const login = async (phone: string, password: string): Promise<User> => {
    const res = await authAPI.login({ phone, password });
    const { token: newToken, user: userData } = res.data;
    localStorage.setItem("pantrypal_token", newToken);
    localStorage.setItem("pantrypal_user", JSON.stringify(userData));
    setToken(newToken);
    setUser(userData);
    return userData;
  };

  const register = async (phone: string, password: string, role: "RETAILER" | "CUSTOMER") => {
    await authAPI.register({ phone, password, role });
  };

  const logout = () => {
    localStorage.removeItem("pantrypal_token");
    localStorage.removeItem("pantrypal_user");
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

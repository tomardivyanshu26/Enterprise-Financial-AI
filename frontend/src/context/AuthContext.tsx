import { createContext, ReactNode, useContext, useEffect, useMemo, useState } from "react";
import { api } from "../services/api";
import { User } from "../services/types";

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (fullName: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState(localStorage.getItem("finsight_token"));
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadMe() {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const { data } = await api.get<User>("/auth/me");
        setUser(data);
      } catch {
        localStorage.removeItem("finsight_token");
        setToken(null);
      } finally {
        setLoading(false);
      }
    }
    loadMe();
  }, [token]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      loading,
      async login(email, password) {
        const { data } = await api.post<{ access_token: string }>("/auth/login", { email, password });
        localStorage.setItem("finsight_token", data.access_token);
        setToken(data.access_token);
      },
      async register(fullName, email, password) {
        await api.post("/auth/register", { full_name: fullName, email, password });
        const { data } = await api.post<{ access_token: string }>("/auth/login", { email, password });
        localStorage.setItem("finsight_token", data.access_token);
        setToken(data.access_token);
      },
      logout() {
        localStorage.removeItem("finsight_token");
        setToken(null);
        setUser(null);
      },
    }),
    [loading, token, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}

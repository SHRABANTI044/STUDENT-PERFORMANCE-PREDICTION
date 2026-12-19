import { createContext, useContext, useState, type ReactNode } from "react";

export type User = {
  id: string;
  name: string;
  email: string;
};

type AuthResult = { ok: boolean; error?: string };

type AuthContextType = {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  authError: string | null;
  register: (name: string, email: string, password: string) => Promise<AuthResult>;
  login: (email: string, password: string) => Promise<AuthResult>;
  logout: () => Promise<AuthResult>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function nameFromEmail(email: string): string {
  const local = email.split("@")[0]?.trim();
  if (!local) return "Guest";
  return local
    .replace(/[._-]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  const register = async (name: string, email: string, _password: string): Promise<AuthResult> => {
    const trimmedEmail = email.trim();
    const trimmedName = name.trim();
    setUser({
      id: "local-user",
      name: trimmedName || nameFromEmail(trimmedEmail),
      email: trimmedEmail,
    });
    return { ok: true };
  };

  const login = async (email: string, _password: string): Promise<AuthResult> => {
    const trimmedEmail = email.trim();
    setUser({
      id: "local-user",
      name: nameFromEmail(trimmedEmail),
      email: trimmedEmail,
    });
    return { ok: true };
  };

  const logout = async (): Promise<AuthResult> => {
    setUser(null);
    return { ok: true };
  };

  const value: AuthContextType = {
    user,
    isAuthenticated: !!user,
    isLoading: false,
    authError: null,
    register,
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}

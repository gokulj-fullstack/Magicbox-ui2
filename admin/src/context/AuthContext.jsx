import { createContext, useContext, useEffect, useState } from "react";
import {
  clearAdminSession,
  getAdminSession,
  refreshAdminToken,
  setAdminSession,
  subscribeAdminAuth
} from "../api/client";
import { adminApi } from "../api/endpoints";

const AuthContext = createContext(null);
const ADMIN_HINT_KEY = "magix-admin-hint";

function readHint() {
  try {
    const raw = localStorage.getItem(ADMIN_HINT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeHint(user) {
  try {
    if (user) localStorage.setItem(ADMIN_HINT_KEY, JSON.stringify(user));
    else localStorage.removeItem(ADMIN_HINT_KEY);
  } catch {
    // ignore
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => getAdminSession());
  const [initializing, setInitializing] = useState(true);

  useEffect(() => subscribeAdminAuth((next) => setSession(next)), []);

  useEffect(() => {
    let active = true;
    (async () => {
      const hint = readHint();
      if (hint) {
        try {
          await refreshAdminToken();
          const snap = getAdminSession();
          if (!snap.user && hint) {
            setAdminSession({ ...snap, user: hint });
          }
        } catch {
          writeHint(null);
        }
      }
      if (active) setInitializing(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const login = async (email, password) => {
    const data = await adminApi.login({ email, password });
    if (data?.user?.role !== "admin") {
      throw new Error("This account does not have admin privileges (is_staff/is_superuser required).");
    }
    setAdminSession({
      token: data.token,
      expiresAt: data.token_expires_at,
      user: data.user
    });
    writeHint(data.user);
    return data;
  };

  const logout = async () => {
    try {
      await adminApi.logout();
    } catch {
      // ignore
    }
    clearAdminSession();
    writeHint(null);
  };

  const adminUser = session.token ? session.user : null;

  return (
    <AuthContext.Provider
      value={{
        initializing,
        adminUser,
        isAdmin: Boolean(adminUser),
        login,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

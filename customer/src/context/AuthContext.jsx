import { createContext, useContext, useEffect, useState } from "react";
import {
  clearRoleSession,
  getAuthSnapshot,
  refreshAccessToken,
  setRoleSession,
  subscribeAuthChanges
} from "../api/client";
import { api } from "../api/endpoints";

const AuthContext = createContext(null);

const USER_META_KEY = "magix-auth-hints";

function readHints() {
  try {
    const raw = localStorage.getItem(USER_META_KEY);
    return raw ? JSON.parse(raw) : { customer: null, admin: null };
  } catch {
    return { customer: null, admin: null };
  }
}

function writeHints(next) {
  try {
    localStorage.setItem(USER_META_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}

export function AuthProvider({ children }) {
  const [sessions, setSessions] = useState(() => getAuthSnapshot());
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    const unsubscribe = subscribeAuthChanges((next) => setSessions(next));
    return unsubscribe;
  }, []);

  // Attempt silent refresh on mount only for roles that have a non-sensitive UI hint
  useEffect(() => {
    let active = true;
    (async () => {
      const hints = readHints();
      const tasks = [];
      for (const role of ["customer", "admin"]) {
        if (hints[role]) {
          tasks.push(
            refreshAccessToken(role)
              .then(() => {
                const snap = getAuthSnapshot();
                if (!snap[role].user && hints[role]) {
                  setRoleSession(role, {
                    token: snap[role].token,
                    expiresAt: snap[role].expiresAt,
                    user: hints[role]
                  });
                }
              })
              .catch(() => {
                const latest = readHints();
                latest[role] = null;
                writeHints(latest);
              })
          );
        }
      }
      await Promise.allSettled(tasks);
      if (active) setInitializing(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const persistRoleHint = (role, user) => {
    const hints = readHints();
    hints[role] = user || null;
    writeHints(hints);
  };

  const login = async (email, password) => {
    const data = await api.login({ email, password });
    const role = data.user?.role === "admin" ? "admin" : "customer";
    setRoleSession(role, {
      token: data.token,
      expiresAt: data.token_expires_at,
      user: data.user
    });
    persistRoleHint(role, data.user);
    return data;
  };

  const register = async ({ name, email, password, phone }) => {
    const data = await api.register({ name, email, password, phone });
    if (data.token && data.user) {
      setRoleSession("customer", {
        token: data.token,
        expiresAt: data.token_expires_at,
        user: data.user
      });
      persistRoleHint("customer", data.user);
    }
    return data;
  };

  const loginWithGoogle = async (credential) => {
    const data = await api.googleAuth(credential);
    setRoleSession("customer", {
      token: data.token,
      expiresAt: data.token_expires_at,
      user: data.user
    });
    persistRoleHint("customer", data.user);
    return data;
  };

  const logout = async (role = "customer") => {
    try {
      await api.logout(role);
    } catch {
      // Ignore network errors when clearing client state
    }
    clearRoleSession(role);
    persistRoleHint(role, null);
  };

  const customerUser = sessions.customer?.token ? sessions.customer.user : null;
  const adminUser = sessions.admin?.token ? sessions.admin.user : null;

  return (
    <AuthContext.Provider
      value={{
        initializing,
        customerUser,
        adminUser,
        isCustomer: Boolean(customerUser),
        isAdmin: Boolean(adminUser),
        login,
        register,
        loginWithGoogle,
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

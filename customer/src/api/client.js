const API_BASE_STORAGE_KEY = "magix-api-base-url";

export function getApiBaseUrl() {
  try {
    const custom = localStorage.getItem(API_BASE_STORAGE_KEY);
    if (custom && custom.trim()) {
      return custom.trim().replace(/\/+$/, "");
    }
  } catch {
    // ignore storage failures
  }
  const envBase = import.meta.env?.VITE_API_BASE_URL || "";
  return String(envBase).trim().replace(/\/+$/, "");
}

export function setCustomApiBaseUrl(url) {
  try {
    const cleaned = String(url || "").trim().replace(/\/+$/, "");
    if (cleaned) {
      localStorage.setItem(API_BASE_STORAGE_KEY, cleaned);
    } else {
      localStorage.removeItem(API_BASE_STORAGE_KEY);
    }
  } catch {
    // ignore
  }
}

export function resolveMediaUrl(url) {
  if (!url) return "";
  try {
    const local = url.startsWith("/images/");
    const base = local ? location.origin : getApiBaseUrl() || location.origin;
    const media = new URL(url,base+"/");
    if (media.protocol==="http:" && base.startsWith("https:")) {
      if (/^(localhost|127\.0\.0\.1)$/.test(media.hostname) && !local)
        return new URL(media.pathname+media.search,base).href;
      media.protocol="https:";
    }
    return ["https:","http:"].includes(media.protocol)?media.href:"";
  } catch { return ""; }
}

export function extractApiError(payload, fallback = "Something went wrong.") {
  if (!payload) return fallback;
  if (typeof payload === "string") return payload;
  if (payload.error && typeof payload.error === "string") return payload.error;
  if (payload.message && typeof payload.message === "string") return payload.message;
  if (payload.detail && typeof payload.detail === "string") return payload.detail;
  if (payload.errors && typeof payload.errors === "object") {
    const firstKey = Object.keys(payload.errors)[0];
    if (firstKey) {
      const val = payload.errors[firstKey];
      if (Array.isArray(val) && val.length) {
        return `${firstKey}: ${val[0]}`;
      }
      if (typeof val === "string") {
        return `${firstKey}: ${val}`;
      }
    }
  }
  const keys = Object.keys(payload);
  for (const k of keys) {
    const val = payload[k];
    if (Array.isArray(val) && typeof val[0] === "string") {
      return `${k}: ${val[0]}`;
    }
    if (typeof val === "string") {
      return `${k}: ${val}`;
    }
  }
  return fallback;
}

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

// In-memory dual-role tokens (never store refresh tokens in localStorage)
const tokenStore = {
  customer: { token: null, expiresAt: 0, user: null },
  admin: { token: null, expiresAt: 0, user: null }
};

const refreshInFlight = {
  customer: null,
  admin: null
};

let authListener = null;
export function subscribeAuthChanges(fn) {
  authListener = fn;
  return () => {
    if (authListener === fn) authListener = null;
  };
}

function notifyAuthChange() {
  if (authListener) {
    authListener({
      customer: { ...tokenStore.customer },
      admin: { ...tokenStore.admin }
    });
  }
}

export function getAuthSnapshot() {
  return {
    customer: { ...tokenStore.customer },
    admin: { ...tokenStore.admin }
  };
}

export function setRoleSession(role, { token, expiresAt, user }) {
  if (role !== "customer" && role !== "admin") return;
  tokenStore[role] = {
    token: token || null,
    expiresAt: expiresAt || 0,
    user: user || tokenStore[role].user || null
  };
  notifyAuthChange();
}

export function clearRoleSession(role) {
  if (role !== "customer" && role !== "admin") return;
  tokenStore[role] = { token: null, expiresAt: 0, user: null };
  notifyAuthChange();
}

export async function refreshAccessToken(role = "customer") {
  if (refreshInFlight[role]) {
    return refreshInFlight[role];
  }

  refreshInFlight[role] = (async () => {
    const base = getApiBaseUrl();
    const res = await fetch(`${base}/api/auth/refresh/`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role })
    });

    if (res.status === 409) {
      // Backend 5s concurrent refresh conflict window: wait briefly and return current token if updated
      await new Promise((r) => setTimeout(r, 400));
      if (tokenStore[role].token) {
        return tokenStore[role].token;
      }
      throw new ApiError("Session refresh in progress.", 409, null);
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      clearRoleSession(role);
      throw new ApiError(extractApiError(data, "Session expired."), res.status, data);
    }

    setRoleSession(role, {
      token: data.token,
      expiresAt: data.token_expires_at,
      user: data.user || tokenStore[role].user
    });
    return data.token;
  })();

  try {
    return await refreshInFlight[role];
  } finally {
    refreshInFlight[role] = null;
  }
}

export async function apiRequest(path, options = {}) {
  const {
    method = "GET",
    body,
    role = null, // 'customer' | 'admin' | null
    headers = {},
    isFormData = false,
    retryOn401 = true,
    signal,
    timeoutMs = 15000
  } = options;

  const base = getApiBaseUrl();
  const url = path.startsWith("http") ? path : `${base}${path}`;

  let activeRole = role;
  if (!activeRole) {
    if (tokenStore.customer.token) activeRole = "customer";
    else if (tokenStore.admin.token) activeRole = "admin";
  }

  // Proactive refresh if within 30s of expiry
  if (activeRole && tokenStore[activeRole]?.token && tokenStore[activeRole].expiresAt) {
    const nowSec = Math.floor(Date.now() / 1000);
    if (tokenStore[activeRole].expiresAt - nowSec < 30 && retryOn401) {
      try {
        await refreshAccessToken(activeRole);
      } catch {
        // Proceed; server will respond 401 if invalid
      }
    }
  }

  const finalHeaders = { ...headers };
  if (!isFormData && body !== undefined && !finalHeaders["Content-Type"]) {
    finalHeaders["Content-Type"] = "application/json";
  }

  if (activeRole && tokenStore[activeRole]?.token && !finalHeaders.Authorization) {
    finalHeaders.Authorization = `Bearer ${tokenStore[activeRole].token}`;
  }

  // Blueprint note: /api/branches/ mutations require X-User-Role: admin
  if (activeRole === "admin" && path.includes("/api/branches") && method !== "GET") {
    finalHeaders["X-User-Role"] = "admin";
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  let res;
  try {
    res = await fetch(url, {
      method,
      credentials: "include",
      headers: finalHeaders,
      body:
        body === undefined
          ? undefined
          : isFormData
            ? body
            : JSON.stringify(body),
      signal: signal ? AbortSignal.any([signal, controller.signal]) : controller.signal
    });
  } catch (error) {
    const message = error.name === "AbortError"
      ? "This is taking longer than expected. Please check your connection."
      : "We couldn’t connect. Please check your connection and try again.";
    throw new ApiError(message, 0, null);
  } finally {
    clearTimeout(timer);
  }

  if (res.status === 401 && activeRole && retryOn401 && !path.includes("/api/auth/refresh/")) {
    try {
      await refreshAccessToken(activeRole);
      return apiRequest(path, { ...options, retryOn401: false });
    } catch (refreshErr) {
      throw refreshErr;
    }
  }

  if (res.status === 204) {
    return null;
  }

  const contentType = res.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await res.json().catch(() => ({}))
    : await res.text().catch(() => "");

  if (!res.ok) {
    throw new ApiError(
      res.status >= 500 || typeof data === "string"
        ? "The service is temporarily unavailable. Please try again shortly."
        : extractApiError(data, "We couldn’t complete that request. Please check your details."),
      res.status,
      data
    );
  }

  return data;
}

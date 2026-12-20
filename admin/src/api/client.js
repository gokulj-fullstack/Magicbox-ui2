const API_BASE_STORAGE_KEY = "magix-admin-api-base-url";

export function getApiBaseUrl() {
  try {
    const custom = localStorage.getItem(API_BASE_STORAGE_KEY);
    if (custom && custom.trim()) {
      return custom.trim().replace(/\/+$/, "");
    }
  } catch {
    // ignore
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
  if (/^https?:\/\//i.test(url)) return url;
  const base = getApiBaseUrl();
  if (!base) return url;
  return url.startsWith("/") ? `${base}${url}` : `${base}/${url}`;
}

export function extractApiError(payload, fallback = "Request failed.") {
  if (!payload) return fallback;
  if (typeof payload === "string") return payload;
  if (payload.error && typeof payload.error === "string") return payload.error;
  if (payload.message && typeof payload.message === "string") return payload.message;
  if (payload.detail && typeof payload.detail === "string") return payload.detail;
  if (payload.errors && typeof payload.errors === "object") {
    const firstKey = Object.keys(payload.errors)[0];
    if (firstKey) {
      const val = payload.errors[firstKey];
      if (Array.isArray(val) && val.length) return `${firstKey}: ${val[0]}`;
      if (typeof val === "string") return `${firstKey}: ${val}`;
    }
  }
  for (const k of Object.keys(payload)) {
    const val = payload[k];
    if (Array.isArray(val) && typeof val[0] === "string") return `${k}: ${val[0]}`;
    if (typeof val === "string") return `${k}: ${val}`;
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

// In-memory admin token (mb_refresh_admin HttpOnly cookie handles persistence)
let adminSession = { token: null, expiresAt: 0, user: null };
let refreshPromise = null;
let listener = null;

export function subscribeAdminAuth(fn) {
  listener = fn;
  return () => {
    if (listener === fn) listener = null;
  };
}

export function getAdminSession() {
  return { ...adminSession };
}

export function setAdminSession({ token, expiresAt, user }) {
  adminSession = {
    token: token || null,
    expiresAt: expiresAt || 0,
    user: user || adminSession.user || null
  };
  if (listener) listener({ ...adminSession });
}

export function clearAdminSession() {
  adminSession = { token: null, expiresAt: 0, user: null };
  if (listener) listener({ ...adminSession });
}

export async function refreshAdminToken() {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const base = getApiBaseUrl();
    const res = await fetch(`${base}/api/auth/refresh/`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: "admin" })
    });

    if (res.status === 409) {
      await new Promise((r) => setTimeout(r, 400));
      if (adminSession.token) return adminSession.token;
      throw new ApiError("Session refresh in progress.", 409, null);
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      clearAdminSession();
      throw new ApiError(extractApiError(data, "Admin session expired."), res.status, data);
    }

    setAdminSession({
      token: data.token,
      expiresAt: data.token_expires_at,
      user: data.user || adminSession.user
    });
    return data.token;
  })();

  try {
    return await refreshPromise;
  } finally {
    refreshPromise = null;
  }
}

export async function apiRequest(path, options = {}) {
  const {
    method = "GET",
    body,
    headers = {},
    isFormData = false,
    auth = true,
    retryOn401 = true,
    timeoutMs = 18000
  } = options;

  const base = getApiBaseUrl();
  const url = path.startsWith("http") ? path : `${base}${path}`;

  if (auth && adminSession.token && adminSession.expiresAt) {
    const nowSec = Math.floor(Date.now() / 1000);
    if (adminSession.expiresAt - nowSec < 30 && retryOn401) {
      try {
        await refreshAdminToken();
      } catch {
        // Proceed; server returns 401 if invalid
      }
    }
  }

  const finalHeaders = { ...headers };
  if (!isFormData && body !== undefined && !finalHeaders["Content-Type"]) {
    finalHeaders["Content-Type"] = "application/json";
  }

  if (auth && adminSession.token && !finalHeaders.Authorization) {
    finalHeaders.Authorization = `Bearer ${adminSession.token}`;
  }

  // Blueprint §5.5: /api/branches/ mutations require X-User-Role: admin
  if (auth && path.includes("/api/branches") && method !== "GET") {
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
      signal: controller.signal
    });
  } catch (error) {
    const message = error.name === "AbortError"
      ? "This is taking longer than expected. Please check your connection."
      : "We couldn’t connect. Please check your connection and try again.";
    throw new ApiError(message, 0, null);
  } finally {
    clearTimeout(timer);
  }

  if (res.status === 401 && auth && retryOn401 && !path.includes("/api/auth/refresh/")) {
    await refreshAdminToken();
    return apiRequest(path, { ...options, retryOn401: false });
  }

  if (res.status === 204) return null;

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

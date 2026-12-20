import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { getApiBaseUrl, setCustomApiBaseUrl } from "../api/client";
import { api } from "../api/endpoints";

const RealtimeContext = createContext(null);

export function RealtimeProvider({ children }) {
  const [backendStatus, setBackendStatus] = useState("checking"); // 'checking' | 'online' | 'offline'
  const [sseStatus, setSseStatus] = useState("disconnected"); // 'disconnected' | 'connecting' | 'connected'
  const [lastHealthCheck, setLastHealthCheck] = useState(null);
  const [stockOverrides, setStockOverrides] = useState({});
  const [recentEvents, setRecentEvents] = useState([]);
  const [apiBaseUrl, setApiBaseUrlState] = useState(() => getApiBaseUrl());

  const listenersRef = useRef(new Set());

  const subscribeEvents = useCallback((fn) => {
    listenersRef.current.add(fn);
    return () => listenersRef.current.delete(fn);
  }, []);

  const checkHealth = useCallback(async () => {
    try {
      const data = await api.getHealth();
      // Static hosts may return the storefront HTML for unknown API paths.
      if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Invalid health response");
      setBackendStatus("online");
      setLastHealthCheck(data?.timestamp || new Date().toISOString());
      return true;
    } catch {
      setBackendStatus("offline");
      setSseStatus("disconnected");
      return false;
    }
  }, []);

  const updateBackendUrl = useCallback(
    async (nextUrl) => {
      setCustomApiBaseUrl(nextUrl);
      setApiBaseUrlState(getApiBaseUrl());
      setBackendStatus("checking");
      return checkHealth();
    },
    [checkHealth]
  );

  // Periodic health check
  useEffect(() => {
    // Cancel the first scheduled probe if StrictMode immediately remounts the provider.
    const initial = setTimeout(checkHealth, 0);
    const timer = setInterval(checkHealth, 30000);
    return () => {
      clearTimeout(initial);
      clearInterval(timer);
    };
  }, [checkHealth]);

  // SSE stream when backend is online
  useEffect(() => {
    if (backendStatus !== "online") {
      setSseStatus("disconnected");
      return undefined;
    }

    const base = getApiBaseUrl();
    const streamUrl = `${base}/api/inventory/stream/`;
    setSseStatus("connecting");

    const source = new EventSource(streamUrl);

    source.addEventListener("connected", () => {
      setSseStatus("connected");
    });

    source.onopen = () => {
      setSseStatus("connected");
    };

    source.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        const type = parsed?.type || "message";
        const payload = parsed?.data || {};

        setRecentEvents((prev) => [
          { id: Date.now() + Math.random(), type, data: payload, at: new Date().toISOString() },
          ...prev.slice(0, 24)
        ]);

        if (
          (type === "stock_update" ||
            type === "product_updated" ||
            type === "variant_updated") &&
          payload?.product_id
        ) {
          setStockOverrides((prev) => ({
            ...prev,
            [payload.product_id]: {
              available_stock:
                payload.available_stock ?? payload.stock ?? prev[payload.product_id]?.available_stock,
              stock_status: payload.stock_status ?? prev[payload.product_id]?.stock_status
            }
          }));
        }

        listenersRef.current.forEach((fn) => fn(parsed));
      } catch {
        // Ignore malformed heartbeat/data frames
      }
    };

    source.onerror = () => {
      setSseStatus("connecting");
    };

    return () => {
      source.close();
      setSseStatus("disconnected");
    };
  }, [backendStatus, apiBaseUrl]);

  return (
    <RealtimeContext.Provider
      value={{
        backendStatus,
        isOnline: backendStatus === "online",
        sseStatus,
        lastHealthCheck,
        stockOverrides,
        recentEvents,
        apiBaseUrl,
        updateBackendUrl,
        checkHealth,
        subscribeEvents
      }}
    >
      {children}
    </RealtimeContext.Provider>
  );
}

export function useRealtime() {
  const ctx = useContext(RealtimeContext);
  if (!ctx) throw new Error("useRealtime must be used inside RealtimeProvider");
  return ctx;
}

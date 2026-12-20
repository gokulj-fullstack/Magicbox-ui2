import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { getApiBaseUrl, setCustomApiBaseUrl } from "../api/client";
import { adminApi } from "../api/endpoints";

const RealtimeContext = createContext(null);

export function RealtimeProvider({ children }) {
  const [backendStatus, setBackendStatus] = useState("checking");
  const [sseStatus, setSseStatus] = useState("disconnected");
  const [recentEvents, setRecentEvents] = useState([]);
  const [apiBaseUrl, setApiBaseUrl] = useState(() => getApiBaseUrl());

  const listenersRef = useRef(new Set());

  const subscribeEvents = useCallback((fn) => {
    listenersRef.current.add(fn);
    return () => listenersRef.current.delete(fn);
  }, []);

  const checkHealth = useCallback(async () => {
    try {
      await adminApi.getHealth();
      setBackendStatus("online");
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
      setApiBaseUrl(getApiBaseUrl());
      setBackendStatus("checking");
      return checkHealth();
    },
    [checkHealth]
  );

  useEffect(() => {
    checkHealth();
    const t = setInterval(checkHealth, 30000);
    return () => clearInterval(t);
  }, [checkHealth]);

  useEffect(() => {
    if (backendStatus !== "online") {
      setSseStatus("disconnected");
      return undefined;
    }

    const base = getApiBaseUrl();
    const source = new EventSource(`${base}/api/inventory/stream/`);
    setSseStatus("connecting");

    source.addEventListener("connected", () => setSseStatus("connected"));
    source.onopen = () => setSseStatus("connected");

    source.onmessage = (event) => {
      try {
        const parsed = JSON.parse(event.data);
        setRecentEvents((prev) => [
          {
            id: Date.now() + Math.random(),
            type: parsed?.type || "message",
            data: parsed?.data || {},
            at: new Date().toISOString()
          },
          ...prev.slice(0, 29)
        ]);
        listenersRef.current.forEach((fn) => fn(parsed));
      } catch {
        // ignore heartbeats
      }
    };

    source.onerror = () => setSseStatus("connecting");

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

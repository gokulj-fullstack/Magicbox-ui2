import { useState } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { RealtimeProvider, useRealtime } from "./context/RealtimeContext";
import AdminSidebar, { findNavMeta } from "./layout/AdminSidebar";
import AdminHeader from "./layout/AdminHeader";
import AdminAuth from "./pages/AdminAuth";
import OverviewPanel from "./panels/OverviewPanel";
import CataloguePanel from "./panels/CataloguePanel";
import OrdersPanel from "./panels/OrdersPanel";
import AudiencePanel from "./panels/AudiencePanel";
import MarketingPanel from "./panels/MarketingPanel";
import SettingsPanel from "./panels/SettingsPanel";

function AdminShell() {
  const { adminUser, initializing } = useAuth();
  const { backendStatus, checkHealth } = useRealtime();
  const [section, setSection] = useState("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [refreshSignal, setRefreshSignal] = useState(0);

  if (initializing) {
    return (
      <div className="admin-content-wrap">
        <div className="inline-alert">Checking admin session...</div>
      </div>
    );
  }

  if (!adminUser) {
    return (
      <>
        <AdminHeader
          activeSection="overview"
          onOpenMenu={() => {}}
          onRefresh={() => {}}
        />
        <AdminAuth />
      </>
    );
  }

  const meta = findNavMeta(section);

  const renderPanel = () => {
    if (section === "overview") return <OverviewPanel refreshSignal={refreshSignal} />;
    if (["products", "categories", "bulk-import"].includes(section)) {
      return <CataloguePanel activeView={section} refreshSignal={refreshSignal} />;
    }
    if (["orders", "returns"].includes(section)) {
      return <OrdersPanel activeView={section} refreshSignal={refreshSignal} />;
    }
    if (["customers", "loyalty", "reviews", "branches", "messages"].includes(section)) {
      return <AudiencePanel activeView={section} refreshSignal={refreshSignal} />;
    }
    if (["offers", "campaigns", "homepage"].includes(section)) {
      return <MarketingPanel activeView={section} refreshSignal={refreshSignal} />;
    }
    if (["shop-settings", "audit-logs"].includes(section)) {
      return <SettingsPanel activeView={section} refreshSignal={refreshSignal} />;
    }
    return <OverviewPanel refreshSignal={refreshSignal} />;
  };

  return (
    <div className="admin-shell">
      <AdminSidebar
        activeKey={section}
        onSelect={setSection}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="admin-main-area">
        <AdminHeader
          activeSection={section}
          onOpenMenu={() => setSidebarOpen(true)}
          onRefresh={() => setRefreshSignal((s) => s + 1)}
        />

        <main className="admin-content-wrap">
          {meta.desc && section !== "overview" && (
            <p style={{ color: "var(--grey)", marginBottom: "18px", fontSize: "15px" }}>
              {meta.desc}
            </p>
          )}
          {backendStatus !== "online" && (
            <div role="status" className="inline-alert">
              {backendStatus === "checking" ? "Connecting…" : "Connection lost. Changes are paused."}
              {backendStatus === "offline" && <button type="button" className="btn-secondary" onClick={checkHealth}>Retry</button>}
            </div>
          )}
          <div inert={backendStatus !== "online"}>{renderPanel()}</div>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <RealtimeProvider>
        <AdminShell />
      </RealtimeProvider>
    </AuthProvider>
  );
}

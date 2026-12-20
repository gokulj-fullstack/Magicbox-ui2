import { useAuth } from "../context/AuthContext";
import { findNavMeta } from "./AdminSidebar";
import { MenuIcon } from "../components/Icons";

export default function AdminHeader({ activeSection, onOpenMenu, onRefresh }) {
  const { adminUser, logout } = useAuth();

  const meta = findNavMeta(activeSection);

  return (
    <>
      <header className="admin-topbar">
        <div className="admin-topbar-left">
          {adminUser && (
            <button
              type="button"
              className="admin-mobile-btn"
              style={{ gap: "6px" }}
              onClick={onOpenMenu}
            >
              <MenuIcon size={16} />
              <span>Menu</span>
            </button>
          )}
          <div>
            <div style={{ fontSize: "12px", color: "var(--grey)" }}>
              {adminUser ? `${meta.group} / ${meta.label}` : "MAGIX BOX Admin"}
            </div>
            <strong style={{ fontSize: "24px", color: "var(--burgundy)" }}>
              {adminUser ? meta.label : "Sign In"}
            </strong>
          </div>
        </div>

        <div className="admin-topbar-right">
          {adminUser && (
            <>
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: "8px 14px", fontSize: "13px" }}
                onClick={onRefresh}
              >
                Refresh
              </button>
              <span className="tag-chip">
                {adminUser.name || adminUser.email}
              </span>
              <button
                type="button"
                className="header-pill-btn"
                onClick={logout}
              >
                Sign Out
              </button>
            </>
          )}
        </div>
      </header>

    </>
  );
}

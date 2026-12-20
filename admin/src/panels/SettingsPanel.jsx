import { useCallback, useEffect, useState } from "react";
import { adminApi } from "../api/endpoints";
import { useRealtime } from "../context/RealtimeContext";

export default function SettingsPanel({ activeView = "shop-settings", refreshSignal }) {
  const { isOnline } = useRealtime();
  const [config, setConfig] = useState(null);
  const [logs, setLogs] = useState([]);
  const [mfaData, setMfaData] = useState(null);
  const [statusMsg, setStatusMsg] = useState({ type: "", text: "" });

  const loadData = useCallback(async () => {
    if (!isOnline) return;
    const [cRes, lRes] = await Promise.allSettled([
      adminApi.getShopConfig(),
      adminApi.getAuditLogs()
    ]);
    if (cRes.status === "fulfilled") setConfig(cRes.value);
    if (lRes.status === "fulfilled" && Array.isArray(lRes.value)) setLogs(lRes.value);
  }, [isOnline]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshSignal]);

  return (
    <div className="form-grid">
      {statusMsg.text && (
        <div className={`inline-alert ${statusMsg.type}`}>{statusMsg.text}</div>
      )}

      {activeView === "shop-settings" && config && (
        <form
          className="cream-panel form-grid"
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              const updated = await adminApi.updateShopConfig({
                gift_wrapping_enabled: Boolean(config.gift_wrapping_enabled),
                gift_wrapping_price: Number(config.gift_wrapping_price),
                greeting_card_enabled: Boolean(config.greeting_card_enabled),
                greeting_card_price: Number(config.greeting_card_price),
                greeting_card_max_chars: Number(config.greeting_card_max_chars),
                scheduled_delivery_enabled: Boolean(config.scheduled_delivery_enabled),
                min_delivery_days: Number(config.min_delivery_days),
                max_delivery_days: Number(config.max_delivery_days),
                daily_delivery_capacity: Number(config.daily_delivery_capacity),
                standard_shipping_fee: Number(config.standard_shipping_fee),
                free_shipping_threshold: Number(config.free_shipping_threshold),
                loyalty_enabled: Boolean(config.loyalty_enabled),
                points_per_currency: Number(config.points_per_currency),
                min_redemption_points: Number(config.min_redemption_points),
                max_redemption_percent_per_order: Number(config.max_redemption_percent_per_order)
              });
              setConfig(updated);
              setStatusMsg({ type: "success", text: "ShopConfig saved." });
            } catch (err) {
              setStatusMsg({ type: "error", text: err.message });
            }
          }}
        >
          <div className="form-grid-2">
            <label>
              Standard Shipping Fee
              <input
                className="mb-input"
                type="number"
                value={config.standard_shipping_fee ?? 0}
                onChange={(e) => setConfig({ ...config, standard_shipping_fee: e.target.value })}
              />
            </label>
            <label>
              Free Shipping Threshold
              <input
                className="mb-input"
                type="number"
                value={config.free_shipping_threshold ?? 0}
                onChange={(e) => setConfig({ ...config, free_shipping_threshold: e.target.value })}
              />
            </label>
            <label>
              Gift Wrapping Fee
              <input
                className="mb-input"
                type="number"
                value={config.gift_wrapping_price ?? 0}
                onChange={(e) => setConfig({ ...config, gift_wrapping_price: e.target.value })}
              />
            </label>
            <label>
              Greeting Card Fee
              <input
                className="mb-input"
                type="number"
                value={config.greeting_card_price ?? 0}
                onChange={(e) => setConfig({ ...config, greeting_card_price: e.target.value })}
              />
            </label>
            <label>
              Min Delivery Lead Days
              <input
                className="mb-input"
                type="number"
                value={config.min_delivery_days ?? 1}
                onChange={(e) => setConfig({ ...config, min_delivery_days: e.target.value })}
              />
            </label>
            <label>
              Max Delivery Window Days
              <input
                className="mb-input"
                type="number"
                value={config.max_delivery_days ?? 14}
                onChange={(e) => setConfig({ ...config, max_delivery_days: e.target.value })}
              />
            </label>
          </div>
          <div style={{ display: "flex", gap: "18px", flexWrap: "wrap" }}>
            <label style={{ display: "flex", gap: "6px", alignItems: "center" }}>
              <input
                type="checkbox"
                checked={Boolean(config.gift_wrapping_enabled)}
                onChange={(e) => setConfig({ ...config, gift_wrapping_enabled: e.target.checked })}
              />
              Gift Wrapping Enabled
            </label>
            <label style={{ display: "flex", gap: "6px", alignItems: "center" }}>
              <input
                type="checkbox"
                checked={Boolean(config.greeting_card_enabled)}
                onChange={(e) => setConfig({ ...config, greeting_card_enabled: e.target.checked })}
              />
              Greeting Card Enabled
            </label>
            <label style={{ display: "flex", gap: "6px", alignItems: "center" }}>
              <input
                type="checkbox"
                checked={Boolean(config.scheduled_delivery_enabled)}
                onChange={(e) =>
                  setConfig({ ...config, scheduled_delivery_enabled: e.target.checked })
                }
              />
              Scheduled Delivery Enabled
            </label>
            <label style={{ display: "flex", gap: "6px", alignItems: "center" }}>
              <input
                type="checkbox"
                checked={Boolean(config.loyalty_enabled)}
                onChange={(e) => setConfig({ ...config, loyalty_enabled: e.target.checked })}
              />
              Loyalty Enabled
            </label>
          </div>
          <button type="submit" className="btn-primary" style={{ justifySelf: "start" }}>
            Save Settings
          </button>
        </form>
      )}

      {activeView === "audit-logs" && (
        <div className="form-grid">
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Event</th>
                  <th>User</th>
                  <th>Status</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((l) => (
                  <tr key={l.id}>
                    <td>{l.created_at}</td>
                    <td>{l.event_type}</td>
                    <td>{l.user_email}</td>
                    <td>{l.status_result}</td>
                    <td>{l.action_details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="cream-panel form-grid">
            <h3>Two-factor authentication</h3>
            <div className="inline-alert">
              Sign-in currently uses a password only. Setting up an authenticator here does not require a second step at sign-in.
            </div>
            <button
              type="button"
              className="btn-primary"
              style={{ justifySelf: "start" }}
              onClick={async () => {
                const res = await adminApi.mfaSetup();
                setMfaData(res);
              }}
            >
              Generate TOTP Secret &amp; Backup Codes
            </button>
            {mfaData && (
              <div className="panel-card form-grid">
                <div>
                  <strong>Secret:</strong> <code>{mfaData.secret}</code>
                </div>
                <div>
                  <strong>Backup Codes:</strong> {(mfaData.backup_codes || []).join(", ")}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

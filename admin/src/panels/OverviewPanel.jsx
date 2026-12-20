import { useCallback, useEffect, useState } from "react";
import { adminApi } from "../api/endpoints";
import { useRealtime } from "../context/RealtimeContext";

export default function OverviewPanel({ refreshSignal }) {
  const { isOnline, subscribeEvents } = useRealtime();
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    if (!isOnline) return;
    setError("");
    try {
      const data = await adminApi.getDashboard();
      setDashboard(data);
    } catch (err) {
      setError(err.message);
    }
  }, [isOnline]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard, refreshSignal]);

  useEffect(() => {
    return subscribeEvents(() => {
      loadDashboard();
    });
  }, [subscribeEvents, loadDashboard]);

  const monthly = dashboard?.monthly_revenue || [];
  const maxRevenue = Math.max(1, ...monthly.map((m) => Number(m.revenue || 0)));

  return (
    <div className="form-grid">
      <div className="page-header">
        <div>
          <h1>Overview Dashboard</h1>
          <p className="page-subtitle">
            Sales, orders and inventory at a glance.
          </p>
        </div>
        <button type="button" className="btn-secondary" onClick={loadDashboard}>
          Refresh summary
        </button>
      </div>

      {error && <div className="inline-alert error">{error}</div>}

      <div className="kpi-grid">
        <div className="kpi-card">
          <small>Total Revenue</small>
          <strong>₹{Number(dashboard?.total_revenue ?? 0).toFixed(2)}</strong>
          <small>Today: ₹{Number(dashboard?.today_revenue ?? 0).toFixed(2)}</small>
        </div>
        <div className="kpi-card">
          <small>Orders</small>
          <strong>{dashboard?.total_orders ?? 0}</strong>
          <small>
            Today: {dashboard?.orders_today ?? 0} · Pending: {dashboard?.pending_orders ?? 0}
          </small>
        </div>
        <div className="kpi-card">
          <small>Catalogue &amp; Customers</small>
          <strong>{dashboard?.total_products ?? 0} Products</strong>
          <small>
            {dashboard?.total_customers ?? 0} Customers · {dashboard?.total_categories ?? 0} Categories
          </small>
        </div>
        <div className="kpi-card">
          <small>Inventory &amp; Support</small>
          <strong>
            {(dashboard?.low_stock_products ?? 0) + (dashboard?.out_of_stock_products ?? 0)} Alerts
          </strong>
          <small>
            Unread Inbox: {dashboard?.unread_messages ?? 0} · Offers: {dashboard?.total_offers ?? 0}
          </small>
        </div>
      </div>

      <div className="form-grid-2" style={{ alignItems: "start" }}>
        <div className="panel-card form-grid">
          <h3 style={{ color: "var(--burgundy)" }}>6-Month Revenue Trend</h3>
          {monthly.length === 0 ? (
            <p style={{ color: "var(--grey)" }}>No monthly revenue data yet.</p>
          ) : (
            monthly.map((m) => (
              <div key={m.month} style={{ display: "grid", gap: "4px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px" }}>
                  <span>{m.month}</span>
                  <span>
                    ₹{Number(m.revenue || 0).toFixed(0)} ({m.orders} orders)
                  </span>
                </div>
                <div style={{ background: "#f2ede4", height: "8px" }}>
                  <div
                    style={{
                      width: `${(Number(m.revenue || 0) / maxRevenue) * 100}%`,
                      height: "100%",
                      background: "var(--burgundy)"
                    }}
                  />
                </div>
              </div>
            ))
          )}
        </div>

        <div className="panel-card form-grid">
          <h3 style={{ color: "var(--burgundy)" }}>Order Status Breakdown</h3>
          {(dashboard?.status_breakdown || []).length === 0 ? (
            <p style={{ color: "var(--grey)" }}>No orders recorded yet.</p>
          ) : (
            <div className="form-grid-2">
              {dashboard.status_breakdown.map((s) => (
                <div key={s.order_status} className="cream-panel" style={{ padding: "14px" }}>
                  <small style={{ color: "var(--grey)" }}>{s.order_status}</small>
                  <div style={{ fontSize: "24px", color: "var(--burgundy)", fontWeight: 600 }}>
                    {s.count}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="form-grid-2" style={{ alignItems: "start" }}>
        <div className="panel-card">
          <h3 style={{ color: "var(--burgundy)", marginBottom: "12px" }}>
            Low &amp; Out-of-Stock Products
          </h3>
          {[...(dashboard?.out_of_stock_list || []), ...(dashboard?.low_stock_list || [])].length === 0 ? (
            <p style={{ color: "var(--grey)" }}>All products are well stocked.</p>
          ) : (
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Stock</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {[...(dashboard?.out_of_stock_list || []), ...(dashboard?.low_stock_list || [])]
                    .slice(0, 10)
                    .map((p) => (
                      <tr key={p.id}>
                        <td>{p.name}</td>
                        <td>{p.available_stock}</td>
                        <td>{p.stock_status}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="panel-card">
          <h3 style={{ color: "var(--burgundy)", marginBottom: "12px" }}>
            Top Selling Products
          </h3>
          {(dashboard?.top_selling_products || []).length === 0 ? (
            <p style={{ color: "var(--grey)" }}>No sales data yet.</p>
          ) : (
            <div className="data-table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Sold</th>
                    <th>Price</th>
                  </tr>
                </thead>
                <tbody>
                  {dashboard.top_selling_products.map((p) => (
                    <tr key={p.id}>
                      <td>{p.name}</td>
                      <td>{p.sold_count ?? 0}</td>
                      <td>₹{p.price}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="panel-card">
        <h3 style={{ color: "var(--burgundy)", marginBottom: "12px" }}>
          Recent Orders ({(dashboard?.recent_orders || []).length})
        </h3>
        <div className="data-table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Order #</th>
                <th>Status</th>
                <th>Payment</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {(dashboard?.recent_orders || []).map((o) => (
                <tr key={o.id}>
                  <td>{o.order_number}</td>
                  <td>{o.order_status}</td>
                  <td>{o.payment_status}</td>
                  <td>₹{o.total_amount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}

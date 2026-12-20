import { useCallback, useEffect, useState } from "react";
import { adminApi } from "../api/endpoints";
import { useRealtime } from "../context/RealtimeContext";

const ORDER_STATUSES = [
  "Pending",
  "Confirmed",
  "Packed",
  "Shipped",
  "Out for Delivery",
  "Delivered"
];

export default function OrdersPanel({ activeView = "orders", refreshSignal }) {
  const { isOnline } = useRealtime();
  const [orders, setOrders] = useState([]);
  const [returnsQueue, setReturnsQueue] = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [statusMsg, setStatusMsg] = useState({ type: "", text: "" });
  const [trackingEdits, setTrackingEdits] = useState({});

  const loadData = useCallback(async () => {
    if (!isOnline) return;
    try {
      const [oRes, rRes] = await Promise.all([
        adminApi.getOrders({
          status: statusFilter || undefined,
          search: search.trim() || undefined
        }),
        adminApi.getReturns()
      ]);
      setOrders(Array.isArray(oRes?.results) ? oRes.results : oRes || []);
      setReturnsQueue(Array.isArray(rRes?.results) ? rRes.results : rRes || []);
    } catch (err) {
      setStatusMsg({ type: "error", text: err.message });
    }
  }, [isOnline, statusFilter, search]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshSignal]);

  const exportOrdersCsv = () => {
    const header = ["order_number", "order_status", "payment_method", "payment_status", "total_amount", "tracking_id"];
    const rows = orders.map((o) =>
      header.map((k) => `"${String(o[k] ?? "").replace(/"/g, '""')}"`).join(",")
    );
    const blob = new Blob([[header.join(","), ...rows].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "magix-box-orders.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="form-grid">
      <div className="inline-alert" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
        <span>
          {activeView === "orders"
            ? "Advance orders forward (Pending → Confirmed → Packed → Shipped → Out for Delivery → Delivered), attach courier tracking IDs, or resend WhatsApp alerts."
            : "Approve or reject customer return requests, mark returned parcels as received to restore stock, and recheck paid refunds."}
        </span>
        {activeView === "orders" && (
          <button type="button" className="btn-secondary" style={{ padding: "8px 14px", fontSize: "13px" }} onClick={exportOrdersCsv}>
            Export CSV
          </button>
        )}
      </div>

      {statusMsg.text && (
        <div className={`inline-alert ${statusMsg.type}`}>{statusMsg.text}</div>
      )}

      {activeView === "orders" && (
        <div className="form-grid">
          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
            <input
              className="mb-input"
              style={{ flex: 1, minWidth: "220px" }}
              placeholder="Search order #, customer name/email/phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              className="mb-select"
              style={{ width: "200px" }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              {[...ORDER_STATUSES, "Cancelled", "Returned"].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Total</th>
                  <th>Order Status</th>
                  <th>Payment</th>
                  <th>Tracking ID</th>
                  <th>WhatsApp</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <strong>{o.order_number}</strong>
                    </td>
                    <td>₹{o.total_amount}</td>
                    <td>
                      <select
                        className="mb-select"
                        style={{ padding: "6px", width: "150px" }}
                        value={o.order_status}
                        onChange={async (e) => {
                          setStatusMsg({ type: "", text: "" });
                          try {
                            await adminApi.updateOrder(o.id, { order_status: e.target.value });
                            setStatusMsg({ type: "success", text: `Updated ${o.order_number}.` });
                            loadData();
                          } catch (err) {
                            setStatusMsg({ type: "error", text: err.message });
                          }
                        }}
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                        {["Cancelled", "Returned"].includes(o.order_status) && (
                          <option value={o.order_status}>{o.order_status}</option>
                        )}
                      </select>
                    </td>
                    <td>
                      <select
                        className="mb-select"
                        style={{ padding: "6px", width: "120px" }}
                        value={o.payment_status}
                        onChange={async (e) => {
                          try {
                            await adminApi.updateOrder(o.id, { payment_status: e.target.value });
                            loadData();
                          } catch (err) {
                            setStatusMsg({ type: "error", text: err.message });
                          }
                        }}
                      >
                        {["Pending", "Paid", "Failed", "Refunded"].map((ps) => (
                          <option key={ps} value={ps}>
                            {ps}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: "4px" }}>
                        <input
                          className="mb-input"
                          style={{ padding: "6px", width: "130px" }}
                          placeholder="AWB / Tracking"
                          value={
                            trackingEdits[o.id] !== undefined
                              ? trackingEdits[o.id]
                              : o.tracking_id || ""
                          }
                          onChange={(e) =>
                            setTrackingEdits({ ...trackingEdits, [o.id]: e.target.value })
                          }
                        />
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ padding: "6px 8px", fontSize: "12px" }}
                          onClick={async () => {
                            await adminApi.updateOrder(o.id, {
                              tracking_id: trackingEdits[o.id] ?? o.tracking_id ?? ""
                            });
                            setStatusMsg({ type: "success", text: "Tracking ID saved." });
                            loadData();
                          }}
                        >
                          Save
                        </button>
                      </div>
                    </td>
                    <td>
                      <small>{o.whatsapp_status || "Pending"}</small>
                    </td>
                    <td style={{ display: "flex", gap: "6px" }}>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ padding: "6px 10px", fontSize: "12px" }}
                        onClick={async () => {
                          await adminApi.resendOrderWhatsApp(o.id);
                          setStatusMsg({
                            type: "success",
                            text: `WhatsApp resend queued for ${o.order_number}.`
                          });
                        }}
                      >
                        WhatsApp
                      </button>
                      {["Pending", "Confirmed", "Packed"].includes(o.order_status) && (
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ padding: "6px 10px", fontSize: "12px" }}
                          onClick={async () => {
                            const reason = window.prompt("Cancellation reason:");
                            if (!reason) return;
                            try {
                              await adminApi.cancelOrder(o.id, { reason });
                              loadData();
                            } catch (err) {
                              setStatusMsg({ type: "error", text: err.message });
                            }
                          }}
                        >
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeView === "returns" && (
        <div className="form-grid">
          {returnsQueue.length === 0 ? (
            <div className="panel-card">No return requests found.</div>
          ) : (
            returnsQueue.map((ret) => (
              <div className="panel-card" key={ret.id}>
                <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
                  <strong>
                    Return #{ret.id} ({ret.order_number}) · Status: {ret.status} · Refund: ₹
                    {ret.refund_amount} ({ret.refund_status})
                  </strong>
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    {ret.status === "requested" && (
                      <>
                        <button
                          type="button"
                          className="btn-primary"
                          style={{ padding: "6px 12px", fontSize: "12px" }}
                          onClick={async () => {
                            const reason = window.prompt("Approval note:", "Approved by admin");
                            if (!reason) return;
                            await adminApi.actionReturn(ret.id, { action: "approve", reason });
                            loadData();
                          }}
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ padding: "6px 12px", fontSize: "12px" }}
                          onClick={async () => {
                            const reason = window.prompt("Rejection reason:");
                            if (!reason) return;
                            await adminApi.actionReturn(ret.id, { action: "reject", reason });
                            loadData();
                          }}
                        >
                          Reject
                        </button>
                      </>
                    )}
                    {ret.status === "approved" && (
                      <button
                        type="button"
                        className="btn-primary"
                        style={{ padding: "6px 12px", fontSize: "12px" }}
                        onClick={async () => {
                          await adminApi.actionReturn(ret.id, { action: "receive" });
                          loadData();
                        }}
                      >
                        Mark Received
                      </button>
                    )}
                    {ret.status === "received" && ret.refund_status === "awaiting_payment" && (
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ padding: "6px 12px", fontSize: "12px" }}
                        onClick={async () => {
                          try {
                            await adminApi.actionReturn(ret.id, { action: "recheck_payment" });
                            loadData();
                          } catch (err) {
                            setStatusMsg({ type: "error", text: err.message });
                          }
                        }}
                      >
                        Recheck Payment
                      </button>
                    )}
                  </div>
                </div>
                <p style={{ color: "var(--grey)", marginTop: "6px" }}>
                  Reason: {ret.reason}
                  {ret.explanation ? ` — ${ret.explanation}` : ""}
                </p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

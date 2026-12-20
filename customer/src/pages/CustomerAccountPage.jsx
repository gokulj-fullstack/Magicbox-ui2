import { useCallback, useEffect, useState } from "react";
import { api } from "../api/endpoints";
import { useAuth } from "../context/AuthContext";
import { normalizeProduct, useStore } from "../context/StoreContext";
import { useRealtime } from "../context/RealtimeContext";

export function OrderReceiptPage({ orderNumber }) {
  const { guestOrders, formatPrice, navigate } = useStore();
  const { isCustomer, isAdmin } = useAuth();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const match = guestOrders.find((g) => g.order_number === orderNumber);
    const role = isCustomer ? "customer" : isAdmin ? "admin" : null;
    api
      .getOrderByNumber(orderNumber, match?.guest_access || null, role)
      .then((res) => setOrder(res))
      .catch((err) => setError(err.message));
  }, [orderNumber, guestOrders, isCustomer, isAdmin]);

  return (
    <section className="page-section">
      <div className="container" style={{ maxWidth: "820px" }}>
        <div className="page-header">
          <div>
            <h1>Order {orderNumber}</h1>
            <p className="page-subtitle">Order receipt &amp; delivery status</p>
          </div>
          <button type="button" className="btn-secondary" onClick={() => navigate("/collections")}>
            Continue Shopping
          </button>
        </div>

        {error && <div className="inline-alert error">{error}</div>}
        {order && (
          <div className="panel-card form-grid">
            <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
              <span>
                Status: <strong>{order.order_status}</strong>
              </span>
              <span>
                Payment: <strong>{order.payment_method} ({order.payment_status})</strong>
              </span>
            </div>
            {order.tracking_id && (
              <div className="inline-alert">Tracking ID: <strong>{order.tracking_id}</strong></div>
            )}
            <p style={{ color: "var(--grey)" }}>
              Delivery Address: {order.delivery_address} {order.delivery_postal_code}
            </p>
            <div>
              {(order.items || []).map((it) => (
                <div
                  key={it.id}
                  style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid #f0ece4" }}
                >
                  <span>
                    {it.product_name || `Product #${it.product}`}
                    {it.color_name ? ` (${it.color_name})` : ""} × {it.quantity}
                  </span>
                  <strong>{formatPrice(Number(it.price) * Number(it.quantity))}</strong>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "20px", fontWeight: 600, color: "var(--burgundy)" }}>
              <span>Total</span>
              <span>{formatPrice(order.total_amount)}</span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default function CustomerAccountPage() {
  const { customerUser, logout } = useAuth();
  const {
    wishlist,
    formatPrice,
    navigate,
    setUnreadNotifications
  } = useStore();
  const { isOnline } = useRealtime();

  const [tab, setTab] = useState("orders");
  const [orders, setOrders] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loyalty, setLoyalty] = useState(null);
  const [recentlyViewed, setRecentlyViewed] = useState([]);
  const [myReviews, setMyReviews] = useState({ reviewed_products: [], awaiting_review: [] });
  const [statusMsg, setStatusMsg] = useState("");

  const [addrForm, setAddrForm] = useState({
    full_name: "",
    phone: "",
    address_line_1: "",
    address_line_2: "",
    landmark: "",
    city: "",
    state: "",
    postal_code: "",
    country: "India",
    address_type: "home"
  });

  const [returnTarget, setReturnTarget] = useState(null);
  const [returnReason, setReturnReason] = useState("");

  const loadAccountData = useCallback(async () => {
    if (!isOnline || !customerUser) return;
    const [ordRes, addrRes, notRes, loyRes, rvRes, revRes] = await Promise.allSettled([
      api.getOrders({}, "customer"),
      api.getAddresses(),
      api.getNotifications({ limit: 30 }),
      api.getLoyaltyMe(),
      api.getRecentlyViewed(),
      api.getMyReviews()
    ]);

    if (ordRes.status === "fulfilled") {
      setOrders(Array.isArray(ordRes.value?.results) ? ordRes.value.results : ordRes.value || []);
    }
    if (addrRes.status === "fulfilled" && Array.isArray(addrRes.value)) {
      setAddresses(addrRes.value);
    }
    if (notRes.status === "fulfilled" && notRes.value) {
      setNotifications(notRes.value.results || []);
      setUnreadNotifications(Number(notRes.value.unread_count || 0));
    }
    if (loyRes.status === "fulfilled") setLoyalty(loyRes.value);
    if (rvRes.status === "fulfilled" && Array.isArray(rvRes.value)) {
      setRecentlyViewed(rvRes.value);
    }
    if (revRes.status === "fulfilled" && revRes.value) {
      setMyReviews(revRes.value);
    }
  }, [isOnline, customerUser, setUnreadNotifications]);

  useEffect(() => {
    loadAccountData();
  }, [loadAccountData]);

  if (!customerUser) {
    return (
      <section className="page-section">
        <div className="container" style={{ maxWidth: "560px" }}>
          <div className="cream-panel form-grid">
            <h2 style={{ color: "var(--burgundy)" }}>Sign In Required</h2>
            <p style={{ color: "var(--grey)" }}>
              Sign in as a customer to view orders, returns, saved addresses, loyalty rewards, and notifications.
            </p>
            <button type="button" className="btn-primary" onClick={() => navigate("/login")}>
              Go to Sign In
            </button>
          </div>
        </div>
      </section>
    );
  }

  const handleCancelOrder = async (orderId) => {
    setStatusMsg("");
    try {
      await api.cancelOrder(orderId, { reason: "Customer requested cancellation" }, "customer");
      setStatusMsg("Order cancelled and stock restored.");
      loadAccountData();
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  const handleSubmitReturn = async (e) => {
    e.preventDefault();
    if (!returnTarget) return;
    try {
      const items = (returnTarget.items || []).map((i) => ({
        order_item_id: i.id,
        quantity: i.quantity
      }));
      await api.createOrderReturn(returnTarget.id, {
        reason: returnReason,
        explanation: "",
        items
      });
      setReturnTarget(null);
      setReturnReason("");
      setStatusMsg("Return request submitted.");
      loadAccountData();
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  const handleCreateAddress = async (e) => {
    e.preventDefault();
    setStatusMsg("");
    try {
      await api.createAddress(addrForm);
      setAddrForm({
        full_name: "",
        phone: "",
        address_line_1: "",
        address_line_2: "",
        landmark: "",
        city: "",
        state: "",
        postal_code: "",
        country: "India",
        address_type: "home"
      });
      setStatusMsg("Address saved.");
      loadAccountData();
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-header">
          <div>
            <h1>Hello, {customerUser.name}</h1>
            <p className="page-subtitle">{customerUser.email}</p>
          </div>
          <button
            type="button"
            className="btn-secondary"
            onClick={async () => {
              await logout("customer");
              navigate("/");
            }}
          >
            Sign Out
          </button>
        </div>

        {statusMsg && <div className="inline-alert" style={{ marginBottom: "20px" }}>{statusMsg}</div>}

        <div className="tab-bar">
          {[
            ["orders", `Orders (${orders.length})`],
            ["addresses", `Addresses (${addresses.length})`],
            ["notifications", `Notifications (${notifications.filter((n) => !n.is_read).length})`],
            ["loyalty", `Loyalty (${loyalty?.account?.balance ?? 0} pts)`],
            ["wishlist", `Wishlist (${wishlist.length})`],
            ["history", "Recently Viewed & Reviews"]
          ].map(([key, label]) => (
            <button
              type="button"
              key={key}
              className={`tab-btn${tab === key ? " active" : ""}`}
              onClick={() => key === "wishlist" ? navigate("/wishlist") : setTab(key)}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "orders" && (
          <div className="form-grid">
            {orders.length === 0 ? (
              <div className="panel-card">No orders placed yet.</div>
            ) : (
              orders.map((o) => (
                <div className="panel-card" key={o.id}>
                  <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
                    <strong>{o.order_number}</strong>
                    <span>
                      {o.order_status} · {formatPrice(o.total_amount)}
                    </span>
                  </div>
                  <p style={{ color: "var(--grey)", margin: "8px 0" }}>
                    {o.delivery_address} {o.tracking_id ? `· Tracking: ${o.tracking_id}` : ""}
                  </p>
                  <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ padding: "8px 14px", fontSize: "13px" }}
                      onClick={() => navigate(`/orders/${o.order_number}`)}
                    >
                      View Receipt
                    </button>
                    {["Pending", "Confirmed", "Packed"].includes(o.order_status) && (
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ padding: "8px 14px", fontSize: "13px" }}
                        onClick={() => handleCancelOrder(o.id)}
                      >
                        Cancel Order
                      </button>
                    )}
                    {o.order_status === "Delivered" && (
                      <button
                        type="button"
                        className="btn-primary"
                        style={{ padding: "8px 14px", fontSize: "13px" }}
                        onClick={() => setReturnTarget(o)}
                      >
                        Request Return
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}

            {returnTarget && (
              <form className="cream-panel form-grid" onSubmit={handleSubmitReturn}>
                <h3>Request Return for {returnTarget.order_number}</h3>
                <input
                  className="mb-input"
                  type="text"
                  placeholder="Reason for return (e.g. Damaged packaging, wrong item)"
                  required
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value)}
                />
                <div style={{ display: "flex", gap: "10px" }}>
                  <button type="submit" className="btn-primary">
                    Submit Return Request
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setReturnTarget(null)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {tab === "addresses" && (
          <div className="form-grid-2" style={{ alignItems: "start" }}>
            <div className="form-grid">
              {addresses.map((a) => (
                <div className="panel-card" key={a.id}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <strong>
                      {a.full_name} ({a.address_type})
                    </strong>
                    {a.is_default && <span className="tag-chip">Default</span>}
                  </div>
                  <p style={{ color: "var(--grey)", margin: "8px 0" }}>
                    {a.address_line_1}, {a.city}, {a.state} {a.postal_code} · {a.phone}
                  </p>
                  <div style={{ display: "flex", gap: "8px" }}>
                    {!a.is_default && (
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ padding: "6px 12px", fontSize: "12px" }}
                        onClick={async () => {
                          await api.setDefaultAddress(a.id);
                          loadAccountData();
                        }}
                      >
                        Set Default
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ padding: "6px 12px", fontSize: "12px" }}
                      onClick={async () => {
                        await api.deleteAddress(a.id);
                        loadAccountData();
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <form className="cream-panel form-grid" onSubmit={handleCreateAddress}>
              <h3>Add Delivery Address</h3>
              <input autoComplete="name"
                className="mb-input"
                type="text"
                placeholder="Full Name"
                required
                value={addrForm.full_name}
                onChange={(e) => setAddrForm({ ...addrForm, full_name: e.target.value })}
              />
              <input autoComplete="tel" type="tel"
                className="mb-input"
                
                placeholder="Phone (+919876543210)"
                required
                value={addrForm.phone}
                onChange={(e) => setAddrForm({ ...addrForm, phone: e.target.value })}
              />
              <input autoComplete="address-line1"
                className="mb-input"
                type="text"
                placeholder="Address Line 1"
                required
                value={addrForm.address_line_1}
                onChange={(e) => setAddrForm({ ...addrForm, address_line_1: e.target.value })}
              />
              <div className="form-grid-2">
                <input autoComplete="address-level2"
                  className="mb-input"
                  type="text"
                  placeholder="City"
                  required
                  value={addrForm.city}
                  onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                />
                <input autoComplete="address-level1"
                  className="mb-input"
                  type="text"
                  placeholder="State"
                  required
                  value={addrForm.state}
                  onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                />
              </div>
              <div className="form-grid-2">
                <input autoComplete="postal-code" inputMode="numeric"
                  className="mb-input"
                  
                  maxLength={6}
                  placeholder="6-Digit PIN Code"
                  required
                  value={addrForm.postal_code}
                  onChange={(e) => setAddrForm({ ...addrForm, postal_code: e.target.value })}
                />
                <select
                  className="mb-select"
                  value={addrForm.address_type}
                  onChange={(e) => setAddrForm({ ...addrForm, address_type: e.target.value })}
                >
                  <option value="home">Home</option>
                  <option value="work">Work</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <button type="submit" className="btn-primary">
                Save Address
              </button>
            </form>
          </div>
        )}

        {tab === "notifications" && (
          <div className="form-grid">
            <div style={{ display: "flex", gap: "10px" }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={async () => {
                  await api.markAllNotificationsRead();
                  loadAccountData();
                }}
              >
                Mark All Read
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={async () => {
                  await api.dismissAllNotifications();
                  loadAccountData();
                }}
              >
                Dismiss All
              </button>
            </div>
            {notifications.map((n) => (
              <div className="panel-card" key={n.id} style={!n.is_read ? { borderLeft: "3px solid var(--burgundy)" } : undefined}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: "10px" }}>
                  <strong>{n.title}</strong>
                  <div style={{ display: "flex", gap: "8px" }}>
                    {!n.is_read && (
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ padding: "4px 10px", fontSize: "12px" }}
                        onClick={async () => {
                          await api.markNotificationRead(n.id);
                          loadAccountData();
                        }}
                      >
                        Read
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ padding: "4px 10px", fontSize: "12px" }}
                      onClick={async () => {
                        await api.dismissNotification(n.id);
                        loadAccountData();
                      }}
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
                <p style={{ color: "var(--grey)", marginTop: "6px" }}>{n.message}</p>
              </div>
            ))}
          </div>
        )}

        {tab === "loyalty" && (
          <div className="form-grid">
            <div className="kpi-grid">
              <div className="kpi-card">
                <small>Available Points</small>
                <strong>{loyalty?.account?.balance ?? 0}</strong>
              </div>
              <div className="kpi-card">
                <small>Lifetime Earned</small>
                <strong>{loyalty?.account?.lifetime_earned ?? 0}</strong>
              </div>
              <div className="kpi-card">
                <small>Lifetime Redeemed</small>
                <strong>{loyalty?.account?.lifetime_redeemed ?? 0}</strong>
              </div>
              <div className="kpi-card">
                <small>Max Order Discount</small>
                <strong>{formatPrice(loyalty?.max_discount_value ?? 0)}</strong>
              </div>
            </div>
            {(loyalty?.transactions || []).map((tx) => (
              <div className="panel-card" key={tx.id}>
                <strong>{tx.transaction_type}</strong> · {tx.points > 0 ? `+${tx.points}` : tx.points} pts —{" "}
                <span style={{ color: "var(--grey)" }}>{tx.description}</span>
              </div>
            ))}
          </div>
        )}


        {tab === "history" && (
          <div className="form-grid">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3>Recently Viewed</h3>
              <button
                type="button"
                className="btn-secondary"
                onClick={async () => {
                  await api.clearRecentlyViewed();
                  setRecentlyViewed([]);
                }}
              >
                Clear History
              </button>
            </div>
            <div className="form-grid-2">
              {recentlyViewed.map((rv) => {
                const p = normalizeProduct(rv.product);
                return (
                  <div className="panel-card" key={p.id}>
                    <strong>{p.title}</strong>
                    <div>{formatPrice(p.price)}</div>
                  </div>
                );
              })}
            </div>

            <h3 style={{ marginTop: "20px" }}>My Reviews ({(myReviews.reviewed_products || []).length})</h3>
            {(myReviews.reviewed_products || []).map((r) => (
              <div className="panel-card" key={r.id}>
                <strong>{r.headline}</strong> · {r.moderation_status}
                <p style={{ color: "var(--grey)", marginTop: "6px" }}>{r.comment}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

import { useCallback, useEffect, useState } from "react";
import { adminApi } from "../api/endpoints";
import { useRealtime } from "../context/RealtimeContext";
import { StarIcon } from "../components/Icons";

export default function AudiencePanel({ activeView = "customers", refreshSignal }) {
  const { isOnline } = useRealtime();
  const [statusMsg, setStatusMsg] = useState({ type: "", text: "" });

  const [customers, setCustomers] = useState([]);
  const [custSearch, setCustSearch] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState(null);

  const [loyaltyAccounts, setLoyaltyAccounts] = useState([]);
  const [loyaltyAdj, setLoyaltyAdj] = useState({ customer_id: "", points: "", reason: "" });

  const [reviews, setReviews] = useState([]);
  const [reviewFilter, setReviewFilter] = useState("pending");

  const [branches, setBranches] = useState([]);
  const [branchForm, setBranchForm] = useState({
    name: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
    phone: "",
    business_hours: "10:00 AM - 9:00 PM"
  });

  const [messages, setMessages] = useState([]);
  const [replyText, setReplyText] = useState({});

  const loadData = useCallback(async () => {
    if (!isOnline) return;
    try {
      const [cRes, lRes, rRes, bRes, mRes] = await Promise.all([
        adminApi.getCustomers({ search: custSearch.trim() || undefined }),
        adminApi.getLoyaltyAccounts(),
        adminApi.getReviews({ status: reviewFilter || undefined }),
        adminApi.getBranches(),
        adminApi.getContactMessages()
      ]);
      setCustomers(Array.isArray(cRes?.results) ? cRes.results : cRes || []);
      setLoyaltyAccounts(Array.isArray(lRes?.results) ? lRes.results : lRes || []);
      setReviews(Array.isArray(rRes?.results) ? rRes.results : rRes || []);
      setBranches(Array.isArray(bRes) ? bRes : bRes?.results || []);
      setMessages(Array.isArray(mRes) ? mRes : mRes?.results || []);
    } catch (err) {
      setStatusMsg({ type: "error", text: err.message });
    }
  }, [isOnline, custSearch, reviewFilter]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshSignal]);

  return (
    <div className="form-grid">
      {statusMsg.text && (
        <div className={`inline-alert ${statusMsg.type}`}>{statusMsg.text}</div>
      )}

      {activeView === "customers" && (
        <div className="form-grid">
          <input
            className="mb-input"
            placeholder="Search customers by name, email, phone, city..."
            value={custSearch}
            onChange={(e) => setCustSearch(e.target.value)}
          />
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Orders</th>
                  <th>Total Spend</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td>{c.name}</td>
                    <td>{c.email}</td>
                    <td>{c.total_orders ?? 0}</td>
                    <td>₹{c.total_spending ?? 0}</td>
                    <td>{c.is_active ? "Active" : "Blocked"}</td>
                    <td style={{ display: "flex", gap: "6px" }}>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ padding: "5px 10px", fontSize: "12px" }}
                        onClick={async () => {
                          const detail = await adminApi.getCustomer(c.id);
                          setSelectedCustomer(detail);
                        }}
                      >
                        History
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ padding: "5px 10px", fontSize: "12px" }}
                        onClick={async () => {
                          await adminApi.updateCustomer(c.id, { is_active: !c.is_active });
                          loadData();
                        }}
                      >
                        {c.is_active ? "Block" : "Unblock"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {selectedCustomer && (
            <div className="cream-panel form-grid">
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <h3>{selectedCustomer.name} — Order History</h3>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ padding: "4px 10px" }}
                  onClick={() => setSelectedCustomer(null)}
                >
                  Close
                </button>
              </div>
              {(selectedCustomer.orders || []).length === 0 ? (
                <p style={{ color: "var(--grey)" }}>No orders for this customer.</p>
              ) : (
                selectedCustomer.orders.map((o) => (
                  <div key={o.id} className="panel-card" style={{ padding: "12px" }}>
                    {o.order_number} · {o.order_status} · ₹{o.total_amount}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {activeView === "loyalty" && (
        <div className="form-grid-2" style={{ alignItems: "start" }}>
          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Customer ID</th>
                  <th>Balance</th>
                  <th>Earned</th>
                  <th>Redeemed</th>
                </tr>
              </thead>
              <tbody>
                {loyaltyAccounts.map((acc) => (
                  <tr key={acc.id}>
                    <td>{acc.customer}</td>
                    <td>{acc.balance}</td>
                    <td>{acc.lifetime_earned}</td>
                    <td>{acc.lifetime_redeemed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <form
            className="cream-panel form-grid"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await adminApi.adjustLoyaltyPoints({
                  customer_id: Number(loyaltyAdj.customer_id),
                  points: Number(loyaltyAdj.points),
                  reason: loyaltyAdj.reason
                });
                setLoyaltyAdj({ customer_id: "", points: "", reason: "" });
                setStatusMsg({ type: "success", text: "Loyalty points adjusted." });
                loadData();
              } catch (err) {
                setStatusMsg({ type: "error", text: err.message });
              }
            }}
          >
            <h3>Adjust Loyalty Points</h3>
            <input
              className="mb-input"
              type="number"
              placeholder="Customer ID"
              required
              value={loyaltyAdj.customer_id}
              onChange={(e) => setLoyaltyAdj({ ...loyaltyAdj, customer_id: e.target.value })}
            />
            <input
              className="mb-input"
              type="number"
              placeholder="Points (+/- integer)"
              required
              value={loyaltyAdj.points}
              onChange={(e) => setLoyaltyAdj({ ...loyaltyAdj, points: e.target.value })}
            />
            <input
              className="mb-input"
              type="text"
              placeholder="Audit Reason"
              required
              value={loyaltyAdj.reason}
              onChange={(e) => setLoyaltyAdj({ ...loyaltyAdj, reason: e.target.value })}
            />
            <button type="submit" className="btn-primary">
              Apply Adjustment
            </button>
          </form>
        </div>
      )}

      {activeView === "reviews" && (
        <div className="form-grid">
          <div style={{ display: "flex", gap: "8px" }}>
            {["pending", "approved", "rejected", "hidden", ""].map((st) => (
              <button
                type="button"
                key={st || "all"}
                className={`tab-btn${reviewFilter === st ? " active" : ""}`}
                onClick={() => setReviewFilter(st)}
              >
                {st || "All"}
              </button>
            ))}
          </div>
          {reviews.map((rev) => (
            <div className="panel-card" key={rev.id}>
              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
                <strong style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                  <span>{rev.headline || "Review"}</span>
                  <span style={{ color: "var(--gold)", display: "inline-flex", alignItems: "center", gap: "2px" }}>
                    {rev.rating}
                    <StarIcon filled size={13} />
                  </span>
                  <span>· {rev.moderation_status}</span>
                </strong>
                <div style={{ display: "flex", gap: "6px" }}>
                  {["approved", "rejected", "hidden"].map((next) => (
                    <button
                      type="button"
                      key={next}
                      className="btn-secondary"
                      style={{ padding: "5px 10px", fontSize: "12px" }}
                      onClick={async () => {
                        await adminApi.moderateReview(rev.id, { moderation_status: next });
                        loadData();
                      }}
                    >
                      {next}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ padding: "5px 10px", fontSize: "12px" }}
                    onClick={async () => {
                      await adminApi.deleteReview(rev.id);
                      loadData();
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>
              <p style={{ color: "var(--grey)", marginTop: "8px" }}>{rev.comment}</p>
            </div>
          ))}
        </div>
      )}

      {activeView === "branches" && (
        <div className="form-grid-2" style={{ alignItems: "start" }}>
          <form
            className="cream-panel form-grid"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await adminApi.createBranch(branchForm);
                setBranchForm({
                  name: "",
                  address: "",
                  city: "",
                  state: "",
                  pincode: "",
                  phone: "",
                  business_hours: "10:00 AM - 9:00 PM"
                });
                setStatusMsg({ type: "success", text: "Store branch created." });
                loadData();
              } catch (err) {
                setStatusMsg({ type: "error", text: err.message });
              }
            }}
          >
            <h3>Add Store Branch</h3>
            <input
              className="mb-input"
              placeholder="Branch Name"
              required
              value={branchForm.name}
              onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })}
            />
            <input
              className="mb-input"
              placeholder="Street Address"
              required
              value={branchForm.address}
              onChange={(e) => setBranchForm({ ...branchForm, address: e.target.value })}
            />
            <div className="form-grid-2">
              <input
                className="mb-input"
                placeholder="City"
                required
                value={branchForm.city}
                onChange={(e) => setBranchForm({ ...branchForm, city: e.target.value })}
              />
              <input
                className="mb-input"
                placeholder="State"
                required
                value={branchForm.state}
                onChange={(e) => setBranchForm({ ...branchForm, state: e.target.value })}
              />
            </div>
            <div className="form-grid-2">
              <input
                className="mb-input"
                placeholder="PIN Code"
                required
                value={branchForm.pincode}
                onChange={(e) => setBranchForm({ ...branchForm, pincode: e.target.value })}
              />
              <input
                className="mb-input"
                placeholder="Phone"
                required
                value={branchForm.phone}
                onChange={(e) => setBranchForm({ ...branchForm, phone: e.target.value })}
              />
            </div>
            <input
              className="mb-input"
              placeholder="Business Hours"
              value={branchForm.business_hours}
              onChange={(e) => setBranchForm({ ...branchForm, business_hours: e.target.value })}
            />
            <button type="submit" className="btn-primary">
              Create Branch
            </button>
          </form>

          <div className="form-grid">
            {branches.map((b) => (
              <div className="panel-card" key={b.id}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <strong>{b.name}</strong>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ padding: "4px 10px", fontSize: "12px" }}
                    onClick={async () => {
                      await adminApi.deleteBranch(b.id);
                      loadData();
                    }}
                  >
                    Delete
                  </button>
                </div>
                <p style={{ color: "var(--grey)", marginTop: "6px" }}>
                  {b.address}, {b.city}, {b.state} {b.pincode} · {b.phone}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeView === "messages" && (
        <div className="form-grid">
          {messages.map((m) => (
            <div className="panel-card form-grid" key={m.id}>
              <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
                <strong>
                  {m.name} ({m.email}) — {m.subject}
                </strong>
                <span className="tag-chip">
                  {m.status} · Email: {m.email_status || "PENDING"}
                </span>
              </div>
              <p style={{ color: "var(--grey)" }}>{m.message}</p>
              {m.delivery_error && (
                <div className="inline-alert error">SMTP Error: {m.delivery_error}</div>
              )}
              <div style={{ display: "flex", gap: "10px" }}>
                <input
                  className="mb-input"
                  placeholder="Write reply email..."
                  value={replyText[m.id] || ""}
                  onChange={(e) => setReplyText({ ...replyText, [m.id]: e.target.value })}
                />
                <button
                  type="button"
                  className="btn-primary"
                  onClick={async () => {
                    const text = (replyText[m.id] || "").trim();
                    if (!text) return;
                    await adminApi.replyContactMessage(m.id, { message: text });
                    setReplyText({ ...replyText, [m.id]: "" });
                    setStatusMsg({ type: "success", text: `Reply email queued for ${m.email}.` });
                    loadData();
                  }}
                >
                  Send Reply
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

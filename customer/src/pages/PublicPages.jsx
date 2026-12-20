import { useEffect, useState } from "react";
import { api } from "../api/endpoints";
import { useRealtime } from "../context/RealtimeContext";

export function OffersPage() {
  const { isOnline } = useRealtime();
  const [offers, setOffers] = useState([]);
  const [promotions, setPromotions] = useState([]);

  useEffect(() => {
    if (!isOnline) return;
    Promise.allSettled([api.getOffers(), api.getPromotions({ active_only: "true" })]).then(
      ([oRes, pRes]) => {
        if (oRes.status === "fulfilled" && Array.isArray(oRes.value)) setOffers(oRes.value);
        if (pRes.status === "fulfilled" && Array.isArray(pRes.value)) setPromotions(pRes.value);
      }
    );
  }, [isOnline]);

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-header">
          <div>
            <h1 className="display-heading">Offers &amp; Seasonal Campaigns</h1>
            <p className="page-subtitle">Curated gifting privileges and active promotions.</p>
          </div>
        </div>

        {offers.length === 0 && promotions.length === 0 ? (
          <div className="cream-panel">
            <h3>Active Privileges</h3>
            <p style={{ color: "var(--grey)", marginTop: "8px" }}>
              {isOnline
                ? "No active promotional campaigns right now."
                : "Offers are temporarily unavailable. Please check back soon."}
            </p>
          </div>
        ) : (
          <div className="form-grid-2">
            {offers.map((offer) => (
              <div className="panel-card" key={offer.id}>
                <span className="tag-chip">{offer.offer_type}</span>
                <h3 className="display-heading" style={{ fontSize: "28px", marginTop: "10px", color: "var(--burgundy)" }}>
                  {offer.title}
                </h3>
                <p style={{ color: "var(--grey)", margin: "10px 0" }}>{offer.description}</p>
                {offer.code && (
                  <div className="inline-alert">
                    Use code: <strong>{offer.code}</strong>
                  </div>
                )}
              </div>
            ))}
            {promotions.map((promo) => (
              <div className="cream-panel" key={promo.id}>
                <span className="tag-chip">Campaign</span>
                <h3 className="display-heading" style={{ fontSize: "28px", marginTop: "10px", color: "var(--burgundy)" }}>
                  {promo.name}
                </h3>
                <p style={{ color: "var(--grey)", marginTop: "10px" }}>{promo.description}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function ContactPage() {
  const { isOnline } = useRealtime();
  const [branches, setBranches] = useState([]);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: ""
  });
  const [status, setStatus] = useState({ type: "", text: "" });

  useEffect(() => {
    if (!isOnline) return;
    api
      .getBranches()
      .then((res) => {
        if (Array.isArray(res)) setBranches(res);
      })
      .catch(() => {});
  }, [isOnline]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: "", text: "" });
    if (!isOnline) {
      setStatus({
        type: "error",
        text: "Your message hasn’t been sent. Please reconnect and try again."
      });
      return;
    }
    try {
      await api.submitContact(form);
      setStatus({ type: "success", text: "Message sent! Our concierge team will reply soon." });
      setForm({ name: "", email: "", phone: "", subject: "", message: "" });
    } catch (err) {
      setStatus({ type: "error", text: err.message });
    }
  };

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-header">
          <div>
            <h1>Contact &amp; Boutiques</h1>
            <p className="page-subtitle">
              Reach our concierge team or visit a MAGIX BOX boutique in person.
            </p>
          </div>
        </div>

        <div className="form-grid-2" style={{ gap: "40px", alignItems: "start" }}>
          <form className="cream-panel form-grid" onSubmit={handleSubmit}>
            <h2 style={{ fontSize: "28px", color: "var(--burgundy)" }}>Send an Inquiry</h2>
            <div className="form-grid-2">
              <input autoComplete="name"
                className="mb-input"
                type="text"
                placeholder="Your Name"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
              <input autoComplete="email"
                className="mb-input"
                type="email"
                placeholder="Email Address"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div className="form-grid-2">
              <input autoComplete="tel" type="tel"
                className="mb-input"
                
                placeholder="Phone (optional)"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
              <input
                className="mb-input"
                type="text"
                placeholder="Subject"
                required
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
              />
            </div>
            <textarea
              className="mb-textarea"
              rows={5}
              minLength={10}
              placeholder="Your message (at least 10 characters)..."
              required
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
            />
            <button type="submit" className="btn-primary" style={{ justifySelf: "start" }}>
              Send Inquiry
            </button>
            {status.text && (
              <div className={`inline-alert ${status.type}`}>{status.text}</div>
            )}
          </form>

          <div className="form-grid">
            <h2 style={{ fontSize: "28px", color: "var(--burgundy)" }}>Our Stores</h2>
            {branches.length>0 && <iframe loading="lazy" title="Store map" width="100%" height="220" style={{border:0,borderRadius:16}}
              src={"https://maps.google.com/maps?output=embed&q="+encodeURIComponent([branches[0].address,branches[0].city,branches[0].state].join(", "))}/>}
            {branches.length === 0 ? (
              <div className="panel-card">
                <h3 style={{ fontSize: "24px", color: "var(--burgundy)" }}>
                  MAGIX BOX Flagship Boutique
                </h3>
                <p style={{ color: "var(--grey)", marginTop: "8px", lineHeight: 1.6 }}>
                  Chennai, Tamil Nadu · Open Daily 10:00 AM – 9:00 PM
                </p>
              </div>
            ) : (
              branches.map((b) => (
                <div className="panel-card" key={b.id}>
                  <h3 style={{ fontSize: "24px", color: "var(--burgundy)" }}>{b.name}</h3>
                  <p style={{ margin: "8px 0", color: "var(--grey)", lineHeight: 1.6 }}>
                    {b.address}, {b.city}, {b.state} {b.pincode}
                  </p>
                  <p style={{ fontSize: "14px" }}>
                    Phone: {b.phone} · Hours: {b.business_hours}
                  </p>
                  {b.phone && <a className="btn-primary branch-link" href={"tel:"+b.phone.replace(/[^+0-9]/g,"")}>Call</a>}
                  {b.address && (
                    <a
                      href={/^https:\/\//i.test(b.google_maps_link)?b.google_maps_link:"https://www.google.com/maps/dir/?api=1&destination="+encodeURIComponent([b.address,b.city,b.state].join(", "))}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-secondary"
                      style={{ display: "inline-block", marginTop: "14px", padding: "10px 18px" }}
                    >
                      Directions
                    </a>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

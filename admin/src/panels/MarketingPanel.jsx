import { useCallback, useEffect, useState } from "react";
import { resolveMediaUrl } from "../api/client";
import { adminApi } from "../api/endpoints";
import { useRealtime } from "../context/RealtimeContext";

export default function MarketingPanel({ activeView = "offers", refreshSignal }) {
  const { isOnline } = useRealtime();
  const [statusMsg, setStatusMsg] = useState({ type: "", text: "" });

  const [analytics, setAnalytics] = useState(null);
  const [offers, setOffers] = useState([]);
  const [promoCodes, setPromoCodes] = useState([]);
  const [promotions, setPromotions] = useState([]);
  const [banners, setBanners] = useState([]);
  const [heroProducts, setHeroProducts] = useState([]);
  const [homepage, setHomepage] = useState(null);
  const [sectionsJson, setSectionsJson] = useState("[]");
  const [heroUploading, setHeroUploading] = useState(false);
  const [heroImageUrl, setHeroImageUrl] = useState("");

  const [offerForm, setOfferForm] = useState({
    title: "",
    code: "",
    offer_type: "percentage",
    discount_percentage: "10",
    description: ""
  });

  const [codeForm, setCodeForm] = useState({
    code: "",
    discount_type: "percentage",
    discount_value: "15",
    min_cart_value: "500",
    per_customer_limit: "1",
    first_order_only: false
  });

  const [bannerForm, setBannerForm] = useState({
    title: "",
    subtitle: "",
    button_text: "Explore Collection",
    button_link: "/collections",
    image_file: null,
    image_url: ""
  });

  const [heroForm, setHeroForm] = useState({
    product_id: "",
    tagline: "",
    order: "1",
    is_featured: true,
    is_published: true
  });

  const loadData = useCallback(async () => {
    if (!isOnline) return;
    try {
      const [ma, of, pc, pr, bn, hp, hc] = await Promise.all([
        adminApi.getMarketingAnalytics(),
        adminApi.getOffers(),
        adminApi.getPromoCodes(),
        adminApi.getPromotions(),
        adminApi.getBanners(),
        adminApi.getHeroProducts(),
        adminApi.getHomepage()
      ]);
      setAnalytics(ma);
      setOffers(Array.isArray(of) ? of : of?.results || []);
      setPromoCodes(Array.isArray(pc) ? pc : pc?.results || []);
      setPromotions(Array.isArray(pr) ? pr : pr?.results || []);
      setBanners(Array.isArray(bn) ? bn : bn?.results || []);
      setHeroProducts(Array.isArray(hp) ? hp : hp?.results || []);
      setHomepage(hc);
      setSectionsJson(JSON.stringify(hc?.draft_sections || [], null, 2));
    } catch (err) {
      setStatusMsg({ type: "error", text: err.message });
    }
  }, [isOnline]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshSignal]);

  const toggleSectionVisibility = (idx) => {
    try {
      const parsed = JSON.parse(sectionsJson || "[]");
      if (!Array.isArray(parsed) || !parsed[idx]) return;
      parsed[idx].is_visible = !parsed[idx].is_visible;
      setSectionsJson(JSON.stringify(parsed, null, 2));
    } catch {
      // ignore
    }
  };

  const parsedSections = (() => {
    try {
      const p = JSON.parse(sectionsJson || "[]");
      return Array.isArray(p) ? p : [];
    } catch {
      return [];
    }
  })();

  return (
    <div className="form-grid">
      {statusMsg.text && (
        <div className={`inline-alert ${statusMsg.type}`}>{statusMsg.text}</div>
      )}

      {analytics && (
        <div className="marketing-summary">
          <button type="button" className="summary-launcher" popoverTarget="marketing-metrics">
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
              <path d="M4 17V10M10 17V3M16 17V7" />
            </svg>
            Marketing stats
          </button>
          <section id="marketing-metrics" popover="auto" aria-label="Marketing summary">
            <header>
              <strong>Marketing summary</strong>
              <button type="button" popoverTarget="marketing-metrics" popoverTargetAction="hide" aria-label="Close marketing summary">×</button>
            </header>
          <div className="kpi-card">
            <small>Active Offers</small>
            <strong className="formal-number">{analytics.active_offers ?? 0}</strong>
          </div>
          <div className="kpi-card">
            <small>Active Promo Codes</small>
            <strong className="formal-number">{analytics.active_promo_codes ?? 0}</strong>
          </div>
          <div className="kpi-card">
            <small>Total Redemptions</small>
            <strong className="formal-number">{analytics.total_redemptions ?? 0}</strong>
          </div>
          <div className="kpi-card">
            <small>Total Discount Given</small>
            <strong className="formal-number">₹{Number(analytics.total_discount_value ?? 0).toFixed(2)}</strong>
          </div>
          </section>
        </div>
      )}

      {activeView === "offers" && (
        <div className="form-grid">
          <div className="inline-alert">
            <strong>Promo Codes</strong> are entered by shoppers at checkout (e.g.{" "}
            <code>MAGIC15</code>). <strong>Store Offers</strong> appear on the public Offers
            page and can apply automatically.
          </div>

          <div className="form-grid-2" style={{ alignItems: "start" }}>
            <div className="form-grid">
              <form
                className="cream-panel form-grid"
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await adminApi.createPromoCode({
                      ...codeForm,
                      discount_value: Number(codeForm.discount_value),
                      min_cart_value: Number(codeForm.min_cart_value),
                      per_customer_limit: Number(codeForm.per_customer_limit)
                    });
                    setCodeForm({
                      code: "",
                      discount_type: "percentage",
                      discount_value: "15",
                      min_cart_value: "500",
                      per_customer_limit: "1",
                      first_order_only: false
                    });
                    setStatusMsg({ type: "success", text: "Promo code created." });
                    loadData();
                  } catch (err) {
                    setStatusMsg({ type: "error", text: err.message });
                  }
                }}
              >
                <h3>Create Checkout Promo Code</h3>
                <div className="field-group">
                  <label className="field-label">Coupon Code *</label>
                  <input
                    className="mb-input"
                    placeholder="e.g. MAGIC15"
                    required
                    value={codeForm.code}
                    onChange={(e) => setCodeForm({ ...codeForm, code: e.target.value })}
                  />
                </div>
                <div className="form-grid-2">
                  <div className="field-group">
                    <label className="field-label">Discount Type</label>
                    <select
                      className="mb-select"
                      value={codeForm.discount_type}
                      onChange={(e) => setCodeForm({ ...codeForm, discount_type: e.target.value })}
                    >
                      <option value="percentage">Percentage (%)</option>
                      <option value="flat">Flat Amount (₹)</option>
                    </select>
                  </div>
                  <div className="field-group">
                    <label className="field-label">Discount Value *</label>
                    <input
                      className="mb-input"
                      type="number"
                      required
                      value={codeForm.discount_value}
                      onChange={(e) =>
                        setCodeForm({ ...codeForm, discount_value: e.target.value })
                      }
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label">Minimum Cart (₹)</label>
                    <input
                      className="mb-input"
                      type="number"
                      value={codeForm.min_cart_value}
                      onChange={(e) =>
                        setCodeForm({ ...codeForm, min_cart_value: e.target.value })
                      }
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label">Uses Per Customer</label>
                    <input
                      className="mb-input"
                      type="number"
                      value={codeForm.per_customer_limit}
                      onChange={(e) =>
                        setCodeForm({ ...codeForm, per_customer_limit: e.target.value })
                      }
                    />
                  </div>
                </div>
                <label style={{ display: "flex", gap: "8px", alignItems: "center", fontSize: "14px" }}>
                  <input
                    type="checkbox"
                    checked={codeForm.first_order_only}
                    onChange={(e) =>
                      setCodeForm({ ...codeForm, first_order_only: e.target.checked })
                    }
                  />
                  First Order Customers Only
                </label>
                <button type="submit" className="btn-primary">
                  Create Promo Code
                </button>
              </form>

              <div className="form-grid">
                {promoCodes.map((pc) => (
                  <div className="panel-card" key={pc.id}>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <strong>
                        {pc.code} ({pc.discount_type}: {pc.discount_value})
                      </strong>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ padding: "4px 10px", fontSize: "12px" }}
                        onClick={async () => {
                          await adminApi.deletePromoCode(pc.id);
                          loadData();
                        }}
                      >
                        Disable
                      </button>
                    </div>
                    <small style={{ color: "var(--grey)" }}>
                      Used: {pc.current_usage_count ?? 0} · Min Cart: ₹{pc.min_cart_value} ·{" "}
                      {pc.is_active ? "Active" : "Disabled"}
                    </small>
                  </div>
                ))}
              </div>
            </div>

            <div className="form-grid">
              <form
                className="cream-panel form-grid"
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await adminApi.createOffer({
                      ...offerForm,
                      discount_percentage: Number(offerForm.discount_percentage)
                    });
                    setOfferForm({
                      title: "",
                      code: "",
                      offer_type: "percentage",
                      discount_percentage: "10",
                      description: ""
                    });
                    setStatusMsg({ type: "success", text: "Offer created." });
                    loadData();
                  } catch (err) {
                    setStatusMsg({ type: "error", text: err.message });
                  }
                }}
              >
                <h3>Create Storefront Offer</h3>
                <div className="field-group">
                  <label className="field-label">Offer Title *</label>
                  <input
                    className="mb-input"
                    placeholder="e.g. Festive 15% Off Hampers"
                    required
                    value={offerForm.title}
                    onChange={(e) => setOfferForm({ ...offerForm, title: e.target.value })}
                  />
                </div>
                <div className="form-grid-2">
                  <div className="field-group">
                    <label className="field-label">Offer Type</label>
                    <select
                      className="mb-select"
                      value={offerForm.offer_type}
                      onChange={(e) => setOfferForm({ ...offerForm, offer_type: e.target.value })}
                    >
                      <option value="percentage">Percentage</option>
                      <option value="flat">Flat</option>
                      <option value="bogo">BOGO</option>
                      <option value="seasonal">Seasonal</option>
                      <option value="festival">Festival</option>
                    </select>
                  </div>
                  <div className="field-group">
                    <label className="field-label">Discount %</label>
                    <input
                      className="mb-input"
                      type="number"
                      value={offerForm.discount_percentage}
                      onChange={(e) =>
                        setOfferForm({ ...offerForm, discount_percentage: e.target.value })
                      }
                    />
                  </div>
                </div>
                <div className="field-group">
                  <label className="field-label">Display Code (optional)</label>
                  <input
                    className="mb-input"
                    placeholder="Optional code shown on Offers page"
                    value={offerForm.code}
                    onChange={(e) => setOfferForm({ ...offerForm, code: e.target.value })}
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Description</label>
                  <textarea
                    className="mb-textarea"
                    rows={2}
                    placeholder="Short customer-facing offer summary..."
                    value={offerForm.description}
                    onChange={(e) => setOfferForm({ ...offerForm, description: e.target.value })}
                  />
                </div>
                <button type="submit" className="btn-primary">
                  Create Offer
                </button>
              </form>

              <div className="form-grid">
                {offers.map((o) => (
                  <div className="panel-card" key={o.id}>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <strong>{o.title}</strong>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ padding: "4px 10px", fontSize: "12px" }}
                        onClick={async () => {
                          await adminApi.deleteOffer(o.id);
                          loadData();
                        }}
                      >
                        Delete
                      </button>
                    </div>
                    <small style={{ color: "var(--grey)" }}>
                      {o.offer_type} {o.code ? `· Code: ${o.code}` : ""} ·{" "}
                      {o.is_active ? "Active" : "Inactive"}
                    </small>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeView === "campaigns" && (
        <div className="form-grid">
          <div className="inline-alert">
            <strong>Landing Page Connection:</strong> Active <strong>Hero Products</strong> update
            the top Hero section on the storefront landing page, and active{" "}
            <strong>Banners</strong> update the middle Promo Banner section automatically.
          </div>

          <div className="form-grid-2" style={{ alignItems: "start" }}>
            <form
              className="cream-panel form-grid"
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  const fd = new FormData();
                  fd.append("title", bannerForm.title);
                  fd.append("subtitle", bannerForm.subtitle);
                  fd.append("button_text", bannerForm.button_text);
                  fd.append("button_link", bannerForm.button_link);
                  if (bannerForm.image_file) {
                    fd.append("image", bannerForm.image_file);
                  } else if (bannerForm.image_url.trim()) {
                    fd.append("image_url", bannerForm.image_url.trim());
                  }
                  await adminApi.createBanner(fd, true);
                  setBannerForm({
                    title: "",
                    subtitle: "",
                    button_text: "Explore Collection",
                    button_link: "/collections",
                    image_file: null,
                    image_url: ""
                  });
                  setStatusMsg({ type: "success", text: "Landing page banner published." });
                  loadData();
                } catch (err) {
                  setStatusMsg({ type: "error", text: err.message });
                }
              }}
            >
              <h3>Add Landing Page Promo Banner</h3>
              <div className="field-group">
                <label className="field-label">Headline *</label>
                <input
                  className="mb-input"
                  placeholder="e.g. Make Someone's Day Extraordinary."
                  required
                  value={bannerForm.title}
                  onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })}
                />
              </div>
              <div className="field-group">
                <label className="field-label">Subtitle</label>
                <input
                  className="mb-input"
                  placeholder="Short description shown under headline"
                  value={bannerForm.subtitle}
                  onChange={(e) => setBannerForm({ ...bannerForm, subtitle: e.target.value })}
                />
              </div>
              <div className="form-grid-2">
                <div className="field-group">
                  <label className="field-label">Button Label</label>
                  <input
                    className="mb-input"
                    value={bannerForm.button_text}
                    onChange={(e) => setBannerForm({ ...bannerForm, button_text: e.target.value })}
                  />
                </div>
                <div className="field-group">
                  <label className="field-label">Button Link</label>
                  <input
                    className="mb-input"
                    value={bannerForm.button_link}
                    onChange={(e) => setBannerForm({ ...bannerForm, button_link: e.target.value })}
                  />
                </div>
              </div>
              <div className="field-group">
                <label className="field-label">Banner Background Image (Upload or URL, optional)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) =>
                    setBannerForm({ ...bannerForm, image_file: e.target.files?.[0] || null })
                  }
                />
                <input
                  className="mb-input"
                  type="url"
                  placeholder="Or paste image URL (https://...)"
                  style={{ marginTop: "8px" }}
                  value={bannerForm.image_url}
                  onChange={(e) => setBannerForm({ ...bannerForm, image_url: e.target.value })}
                />
                {bannerForm.image_url.trim() && !bannerForm.image_file && (
                  <img
                    src={bannerForm.image_url.trim()}
                    alt="Banner preview"
                    style={{
                      marginTop: "8px",
                      width: "100%",
                      maxWidth: "320px",
                      height: "120px",
                      objectFit: "cover",
                      borderRadius: "8px",
                      border: "1px solid #e5dfd5"
                    }}
                  />
                )}
              </div>
              <button type="submit" className="btn-primary">
                Save Banner
              </button>
            </form>

            <div className="form-grid">
              <form
                className="cream-panel form-grid"
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await adminApi.bulkSaveHeroProducts([
                      {
                        product_id: Number(heroForm.product_id),
                        tagline: heroForm.tagline,
                        order: Number(heroForm.order),
                        is_featured: heroForm.is_featured,
                        is_published: heroForm.is_published
                      }
                    ]);
                    setHeroForm({
                      product_id: "",
                      tagline: "",
                      order: "1",
                      is_featured: true,
                      is_published: true
                    });
                    setStatusMsg({ type: "success", text: "Hero product spotlight saved." });
                    loadData();
                  } catch (err) {
                    setStatusMsg({ type: "error", text: err.message });
                  }
                }}
              >
                <h3>Landing Page Hero Spotlight</h3>
                <div className="form-grid-2">
                  <div className="field-group">
                    <label className="field-label">Product ID *</label>
                    <input
                      className="mb-input"
                      type="number"
                      required
                      placeholder="e.g. 1"
                      value={heroForm.product_id}
                      onChange={(e) => setHeroForm({ ...heroForm, product_id: e.target.value })}
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label">Display Order</label>
                    <input
                      className="mb-input"
                      type="number"
                      value={heroForm.order}
                      onChange={(e) => setHeroForm({ ...heroForm, order: e.target.value })}
                    />
                  </div>
                </div>
                <div className="field-group">
                  <label className="field-label">Hero Overlay Tagline</label>
                  <input
                    className="mb-input"
                    placeholder="e.g. Gift Happiness. Share Magic."
                    value={heroForm.tagline}
                    onChange={(e) => setHeroForm({ ...heroForm, tagline: e.target.value })}
                  />
                </div>
                <button type="submit" className="btn-primary">
                  Update Hero Spotlight
                </button>
              </form>

              <div className="panel-card form-grid">
                <h4>Active Banners ({banners.length}) &amp; Campaigns ({promotions.length})</h4>
                {banners.map((b) => (
                  <div
                    key={b.id}
                    style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid #f0ece4" }}
                  >
                    <span>
                      <strong>{b.title}</strong> — <small style={{ color: "var(--grey)" }}>{b.subtitle}</small>
                    </span>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ padding: "4px 10px", fontSize: "12px" }}
                      onClick={async () => {
                        await adminApi.deleteBanner(b.id);
                        loadData();
                      }}
                    >
                      Delete
                    </button>
                  </div>
                ))}
                {promotions.map((pr) => (
                  <div
                    key={pr.id}
                    style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid #f0ece4" }}
                  >
                    <span>
                      <strong>Campaign: {pr.name}</strong>
                    </span>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ padding: "4px 10px", fontSize: "12px" }}
                      onClick={async () => {
                        await adminApi.deletePromotion(pr.id);
                        loadData();
                      }}
                    >
                      Delete
                    </button>
                  </div>
                ))}
                {heroProducts.map((hp) => (
                  <div key={hp.id} style={{ fontSize: "13px", color: "var(--grey)" }}>
                    Hero Product #{hp.product_id || hp.product} — &quot;{hp.tagline}&quot;
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeView === "homepage" && (
        <div className="cream-panel form-grid">
          <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
            <div>
              <h3>Landing Page Sections</h3>
              <small style={{ color: "var(--grey)" }}>
                {homepage?.published_at ? `Last published: ${homepage.published_at}` : "Draft"}
              </small>
            </div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={async () => {
                  try {
                    const parsed = JSON.parse(sectionsJson);
                    await adminApi.saveHomepageDraft(parsed);
                    setStatusMsg({ type: "success", text: "Homepage draft saved." });
                    loadData();
                  } catch (err) {
                    setStatusMsg({ type: "error", text: err.message });
                  }
                }}
              >
                Save Draft
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={async () => {
                  try {
                    const parsed = JSON.parse(sectionsJson);
                    await adminApi.publishHomepage({ sections: parsed });
                    setStatusMsg({ type: "success", text: "Homepage published to landing page!" });
                    loadData();
                  } catch (err) {
                    setStatusMsg({ type: "error", text: err.message });
                  }
                }}
              >
                Save &amp; Publish Live
              </button>
              {homepage?.can_restore && (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={async () => {
                    await adminApi.restoreHomepage();
                    setStatusMsg({ type: "success", text: "Restored previous published sections into draft." });
                    loadData();
                  }}
                >
                  Restore Previous
                </button>
              )}
            </div>
          </div>

          <div className="form-grid">
            {parsedSections.map((sec, idx) => (
              <div
                key={sec.id || idx}
                className="panel-card"
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px" }}
              >
                <div>
                  <strong>{sec.title || sec.id}</strong>{" "}
                  <small style={{ color: "var(--grey)" }}>({sec.type})</small>
                </div>
                <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px" }}>
                  <input
                    type="checkbox"
                    checked={Boolean(sec.is_visible)}
                    onChange={() => toggleSectionVisibility(idx)}
                  />
                  {sec.is_visible ? "Visible on Landing Page" : "Hidden"}
                </label>
              </div>
            ))}
          </div>

          <div className="field-group">
            <label className="field-label">Upload Hero Background Image (max 5MB)</label>
            {(() => {
              const heroSec = parsedSections.find((s) => s.id === "hero" || s.type === "hero");
              const currentHeroUrl = resolveMediaUrl(heroSec?.center_image || heroSec?.image);
              return currentHeroUrl ? (
                <div style={{ marginBottom: "10px" }}>
                  <img
                    src={currentHeroUrl}
                    alt="Current Hero Background"
                    style={{
                      width: "100%",
                      maxWidth: "360px",
                      height: "160px",
                      objectFit: "cover",
                      borderRadius: "8px",
                      border: "1px solid #e5dfd5"
                    }}
                  />
                </div>
              ) : null;
            })()}
            <input
              type="file"
              accept="image/*"
              disabled={heroUploading}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setHeroUploading(true);
                setStatusMsg({ type: "", text: "" });
                try {
                  const updateHeroSections = (imageUrl) => {
                    const base = Array.isArray(parsedSections) ? [...parsedSections] : [];
                    const idx = base.findIndex((s) => s.id === "hero" || s.type === "hero");
                    if (idx >= 0) {
                      base[idx] = { ...base[idx], center_image: imageUrl, image: imageUrl };
                    } else {
                      base.unshift({
                        id: "hero",
                        type: "hero",
                        title: "Hero Showcase",
                        is_visible: true,
                        center_image: imageUrl,
                        image: imageUrl
                      });
                    }
                    return base;
                  };


                  const fd = new FormData();
                  fd.append("image", file);
                  const uploaded = await adminApi.uploadHomepageImage(fd);
                  const nextSections = updateHeroSections(uploaded.url);
                  setSectionsJson(JSON.stringify(nextSections, null, 2));
                  await adminApi.publishHomepage({ sections: nextSections });
                  setHomepage((prev) => ({
                    ...(prev || {}),
                    draft_sections: nextSections,
                    published_at: new Date().toISOString()
                  }));
                  setStatusMsg({
                    type: "success",
                    text: "Hero background image uploaded & published live to the Storefront!"
                  });
                } catch (err) {
                  setStatusMsg({ type: "error", text: err.message || "Failed to upload hero image." });
                } finally {
                  setHeroUploading(false);
                  e.target.value = "";
                }
              }}
            />
            {heroUploading && (
              <small style={{ color: "var(--grey)", marginTop: "6px", display: "block" }}>
                Uploading and publishing hero image...
              </small>
            )}

            <div style={{ display: "flex", gap: "8px", marginTop: "10px", flexWrap: "wrap" }}>
              <input
                className="mb-input"
                type="url"
                placeholder="Or paste hero image URL (https://...)"
                style={{ flex: 1, minWidth: "240px" }}
                value={heroImageUrl}
                onChange={(e) => setHeroImageUrl(e.target.value)}
              />
              <button
                type="button"
                className="btn-secondary"
                disabled={heroUploading || !heroImageUrl.trim()}
                onClick={async () => {
                  const trimmedUrl = heroImageUrl.trim();
                  if (!trimmedUrl) return;
                  setHeroUploading(true);
                  setStatusMsg({ type: "", text: "" });
                  try {
                    const base = Array.isArray(parsedSections) ? [...parsedSections] : [];
                    const idx = base.findIndex((s) => s.id === "hero" || s.type === "hero");
                    if (idx >= 0) {
                      base[idx] = { ...base[idx], center_image: trimmedUrl, image: trimmedUrl };
                    } else {
                      base.unshift({
                        id: "hero",
                        type: "hero",
                        title: "Hero Showcase",
                        is_visible: true,
                        center_image: trimmedUrl,
                        image: trimmedUrl
                      });
                    }
                    setSectionsJson(JSON.stringify(base, null, 2));
                    await adminApi.publishHomepage({ sections: base });
                    setHomepage((prev) => ({
                      ...(prev || {}),
                      draft_sections: base,
                      published_at: new Date().toISOString()
                    }));
                    setHeroImageUrl("");
                    setStatusMsg({
                      type: "success",
                      text: "Hero background image URL applied & published live to the Storefront!"
                    });
                  } catch (err) {
                    setStatusMsg({ type: "error", text: err.message || "Failed to apply hero image URL." });
                  } finally {
                    setHeroUploading(false);
                  }
                }}
              >
                Apply &amp; Publish URL
              </button>
            </div>
          </div>

        </div>
      )}
    </div>
  );
}

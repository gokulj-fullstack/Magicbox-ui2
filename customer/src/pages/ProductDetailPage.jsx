import {compact,useMedia} from "../layout/AppShell";
import { useEffect, useState } from "react";
import { api } from "../api/endpoints";
import { normalizeProduct, useStore } from "../context/StoreContext";
import { useAuth } from "../context/AuthContext";
import { useRealtime } from "../context/RealtimeContext";
import { ArrowLeftIcon, CheckIcon, HeartIcon, StarIcon } from "../components/Icons";

export default function ProductDetailPage({ slugOrId }) {
  const phone = useMedia(compact);
  const {
    products: fallbackProducts,
    wishlist,
    compareIds,
    toggleCompare,
    toggleWishlist,
    addToCart,
    formatPrice,
    navigate
  } = useStore();
  const { isCustomer } = useAuth();
  const { isOnline, stockOverrides } = useRealtime();

  const [failed,setFailed] = useState(false);
  const [product, setProduct] = useState(null);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [activeImage, setActiveImage] = useState("");
  const [quantity, setQuantity] = useState(1);

  const [pincode, setPincode] = useState("");
  const [pincodeResult, setPincodeResult] = useState(null);
  const [pincodeError, setPincodeError] = useState("");

  const [reviewsData, setReviewsData] = useState({
    results: [],
    avg_rating: 0,
    total_reviews: 0,
    viewer: null
  });
  const [reviewForm, setReviewForm] = useState({ rating: 5, headline: "", comment: "" });
  const [reviewFiles, setReviewFiles] = useState([]);
  const [reviewStatus, setReviewStatus] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      if (!isOnline) {
        const local = fallbackProducts.find(
          (p) => String(p.slug) === String(slugOrId) || String(p.id) === String(slugOrId)
        );
        if (local && active) {
          setProduct(local);
          const v = local.variants?.[0] || null;
          setSelectedVariant(v);
          setActiveImage(v?.images?.[0]?.image || local.image);
        }
        return;
      }

      try {
        setFailed(false);
        const raw = await api.getProduct(slugOrId);
        if (!active) return;
        const norm = normalizeProduct(raw);
        setProduct(norm);
        const v = norm.variants?.find((x) => x.stock > 0) || norm.variants?.[0] || null;
        setSelectedVariant(v);
        setActiveImage(v?.images?.[0]?.image || norm.image);

        if (isCustomer && norm?.id) {
          api.recordRecentlyViewed({ product_id: norm.id }).catch(() => {});
        }

        const rev = await api
          .getProductReviews(norm.id, { sort_by: "recent", include_customer: isCustomer ? "true" : undefined }, isCustomer)
          .catch(() => null);
        if (rev && active) {
          setReviewsData(rev);
        }
      } catch {
        if (active) setFailed(true);
        const local = fallbackProducts.find(
          (p) => String(p.slug) === String(slugOrId) || String(p.id) === String(slugOrId)
        );
        if (local && active) {
          setProduct(local);
          setActiveImage(local.image);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [slugOrId, isOnline, isCustomer, fallbackProducts]);

  if (!product) {
    return (
      <section className="page-section">
        <div className="container">
          <div className="inline-alert">{failed ? "This gift could not be loaded. Please try again shortly." : "Loading gift details..."}</div>
        </div>
      </section>
    );
  }

  const liveOverride = stockOverrides[product.id];
  const effectiveStock = selectedVariant
    ? Number(selectedVariant.stock ?? 0)
    : Number(liveOverride?.available_stock ?? product.available_stock ?? 0);

  const gallery = [
    product.image,
    ...(product.images || []).map((g) => g.image),
    ...(selectedVariant?.images || []).map((g) => g.image)
  ].filter((url, idx, arr) => url && arr.indexOf(url) === idx);

  const isSaved = wishlist.some((w) => w.id === product.id);
  const isCompared = compareIds.includes(product.id);

  const handleCheckPincode = async (e) => {
    e.preventDefault();
    setPincodeError("");
    setPincodeResult(null);
    if (!/^[1-9][0-9]{5}$/.test(pincode.trim())) {
      setPincodeError("Enter a valid 6-digit Indian PIN code.");
      return;
    }
    if (!isOnline) {
      setPincodeError("Delivery estimates are temporarily unavailable.");
      return;
    }
    try {
      const res = await api.checkPincode(pincode.trim(), product.price * quantity);
      setPincodeResult(res);
    } catch (err) {
      setPincodeError(err.message);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setReviewStatus("");
    try {
      const fd = new FormData();
      fd.append("rating", String(reviewForm.rating));
      fd.append("headline", reviewForm.headline);
      fd.append("comment", reviewForm.comment);
      reviewFiles.slice(0, 4).forEach((f) => fd.append("images", f));
      await api.createProductReview(product.id, fd, true);
      setReviewStatus("Review submitted and queued for moderation.");
      setReviewForm({ rating: 5, headline: "", comment: "" });
      setReviewFiles([]);
    } catch (err) {
      setReviewStatus(err.message);
    }
  };

  const handleHelpful = async (reviewId) => {
    if (!isCustomer) {
      navigate("/login");
      return;
    }
    try {
      const res = await api.toggleReviewHelpful(reviewId);
      setReviewsData((prev) => ({
        ...prev,
        results: (prev.results || []).map((r) =>
          r.id === reviewId
            ? { ...r, helpful_count: res.helpful_count, is_helpful_voted_by_me: res.voted }
            : r
        )
      }));
    } catch {
      // ignore
    }
  };

  return (
    <section className="page-section">
      <div className="container">
        <button
          type="button"
          className="btn-secondary"
          style={{ marginBottom: "28px", padding: "10px 18px", display: "inline-flex", alignItems: "center", gap: "8px" }}
          onClick={() => navigate("/collections")}
        >
          <ArrowLeftIcon size={15} />
          <span>Back to Catalog</span>
        </button>

        <div className="pdp-grid">
          <div>
            <div className="gallery" key={selectedVariant?.id} ref={el=>{
              if (el && !el.dataset.ready) {
                el.scrollLeft = Math.max(0,gallery.indexOf(activeImage))*el.clientWidth;
                el.dataset.ready="1";
              }
            }} onScroll={e=>{
              const el=e.currentTarget;
              setActiveImage(gallery[Math.round(el.scrollLeft/el.clientWidth)]);
            }}>
              {gallery.map(src=><img loading="lazy" decoding="async" className="pdp-main-img" key={src} src={src} alt={product.title}/>)}
            </div>
            {gallery.length>1 && <div className="dots">
              {gallery.map((src,i)=><button key={src} aria-label={"Image "+(i+1)} aria-pressed={src===activeImage}
                onClick={e=>{
                  const el=e.currentTarget.parentElement.previousElementSibling;
                  el.scrollTo({left:i*el.clientWidth});
                }}>{phone ? <span aria-hidden="true">&#9679;</span> : <img loading="lazy" alt="" src={src}/>}</button>)}
            </div>}
          </div>

          <div>
            <span className="hero-label">{product.category_name || "MAGIX BOX CURATED"}</span>
            <h1 className="pdp-title">{product.title}</h1>

            <div style={{ marginTop: "10px", color: "var(--gold)", fontSize: "15px", display: "flex", alignItems: "center", gap: "6px" }}>
              <StarIcon filled size={15} />
              <span>
                {Number(reviewsData.avg_rating || product.average_rating).toFixed(1)} (
                {reviewsData.total_reviews || product.review_count || 0} reviews)
              </span>
            </div>

            <div className="pdp-price">
              {formatPrice(product.price)}
              {product.compareAtPrice && <span>{formatPrice(product.compareAtPrice)}</span>}
            </div>

            <div className="inline-alert" style={{ marginBottom: "18px" }}>
              {effectiveStock > 0
                ? `In stock (${effectiveStock} available)`
                : "Currently Out of Stock"}
            </div>

            <details open={!phone}><summary>Description</summary><p style={{ color: "var(--grey)", lineHeight: 1.75, marginBottom: "22px" }}>
              {product.description ||
                "Thoughtfully curated luxury gift from MAGIX BOX, crafted for unforgettable celebrations and effortless presentation."}
            </p></details>

            {Array.isArray(product.variants) && product.variants.length > 0 && (
              <div>
                <strong style={{ fontSize: "14px" }}>
                  Select Finish / Color: {selectedVariant?.color_name}
                </strong>
                <div className="swatch-row">
                  {product.variants.map((v) => (
                    <button
                      type="button"
                      key={v.id}
                      className={`swatch-btn${selectedVariant?.id === v.id ? " active" : ""}`}
                      onClick={() => {
                        setSelectedVariant(v);
                        if (v.images?.[0]?.image) setActiveImage(v.images[0].image);
                      }}
                    >
                      <span
                        className="variant-dot"
                        style={{ background: v.color_code || "#292525" }}
                      />
                      <span>{v.color_name}</span>
                      <small style={{ color: "var(--grey)" }}>({v.stock})</small>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap", marginBottom: "22px" }}>
              <input
                className="mb-input"
                type="number"
                min={1}
                max={Math.max(1, effectiveStock)}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                style={{ width: "90px" }}
              />
              <div className="purchase">
                <strong>{formatPrice(product.price*quantity)}</strong>
                <button className="btn-primary" disabled={effectiveStock<=0 || quantity>effectiveStock}
                  onClick={()=>addToCart(product,selectedVariant,quantity)}>{effectiveStock<=0?"Sold out":"Add to Cart"}</button>

              </div>
              <button
                type="button"
                className="btn-secondary"
                style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
                onClick={() => toggleWishlist(product)}
              >
                <HeartIcon filled={isSaved} size={15} />
                <span>{isSaved ? "Saved" : "Wishlist"}</span>
              </button>
              <button
                type="button"
                className="btn-secondary"
                style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
                onClick={() => toggleCompare(product.id)}
              >
                {isCompared ? (
                  <>
                    <span>In Compare</span>
                    <CheckIcon size={14} />
                  </>
                ) : (
                  <span>+ Compare</span>
                )}
              </button>
            </div>

            <details open={!phone}><summary>Delivery</summary><form className="cream-panel" onSubmit={handleCheckPincode}>
              <strong style={{ display: "block", marginBottom: "10px" }}>
                Check Delivery Availability
              </strong>
              <div style={{ display: "flex", gap: "10px" }}>
                <input
                  className="mb-input"
                  type="text"
                  inputMode="numeric" maxLength={6}
                  placeholder="Enter 6-digit PIN code (e.g. 600001)"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                />
                <button type="submit" className="btn-primary">
                  Check
                </button>
              </div>
              {pincodeError && (
                <div className="inline-alert error" style={{ marginTop: "10px" }}>
                  {pincodeError}
                </div>
              )}
              {pincodeResult && (
                <div className="inline-alert success" style={{ marginTop: "10px" }}>
                  {pincodeResult.city ? `${pincodeResult.city}, ${pincodeResult.state} · ` : ""}
                  {pincodeResult.timeline} · Shipping: {formatPrice(pincodeResult.shipping_fee ?? 0)}
                </div>
              )}
            </form></details>
          </div>
        </div>

        <details open={!phone}><summary>Customer reviews ({reviewsData.total_reviews})</summary>

          {isOnline && isCustomer && reviewsData.viewer?.can_review && (
            <form className="cream-panel form-grid" style={{ marginBottom: "28px" }} onSubmit={handleReviewSubmit}>
              <h3>Write a Verified Review</h3>
              <div className="form-grid-2">
                <select
                  className="mb-select"
                  value={reviewForm.rating}
                  onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} Stars
                    </option>
                  ))}
                </select>
                <input
                  className="mb-input"
                  type="text"
                  maxLength={150}
                  placeholder="Headline"
                  required
                  value={reviewForm.headline}
                  onChange={(e) => setReviewForm({ ...reviewForm, headline: e.target.value })}
                />
              </div>
              <textarea
                className="mb-textarea"
                rows={3}
                placeholder="Share your experience..."
                required
                value={reviewForm.comment}
                onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
              />
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => setReviewFiles(Array.from(e.target.files || []))}
              />
              <button type="submit" className="btn-primary" style={{ justifySelf: "start" }}>
                Submit Review
              </button>
              {reviewStatus && <div className="inline-alert">{reviewStatus}</div>}
            </form>
          )}

          {(reviewsData.results || []).length === 0 ? (
            <div className="panel-card">
              <p style={{ color: "var(--grey)" }}>
                No approved reviews yet for this gift.
              </p>
            </div>
          ) : (
            <div className="form-grid">
              {reviewsData.results.map((rev) => (
                <div className="panel-card" key={rev.id}>
                  <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
                    <strong>{rev.headline || "Customer review"}</strong>
                    <span style={{ color: "var(--gold)", display: "inline-flex", gap: "2px" }}>
                      {Array.from({ length: rev.rating || 5 }).map((_, i) => (
                        <StarIcon key={i} filled size={14} />
                      ))}
                    </span>
                  </div>
                  <p style={{ margin: "10px 0", lineHeight: 1.7 }}>{rev.comment}</p>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "13px", color: "var(--grey)" }}>
                    <span>
                      {rev.customer_name || "Customer"}{" "}
                      {rev.is_verified_purchase ? "· Verified Purchase" : ""}
                    </span>
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ padding: "6px 12px", fontSize: "12px" }}
                      onClick={() => handleHelpful(rev.id)}
                    >
                      Helpful ({rev.helpful_count || 0})
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </details>
      </div>
    </section>
  );
}

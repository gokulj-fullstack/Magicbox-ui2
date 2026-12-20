import { useCallback, useEffect, useState } from "react";
import { resolveMediaUrl } from "../api/client";
import { adminApi } from "../api/endpoints";
import { useRealtime } from "../context/RealtimeContext";
import { HeartIcon, SparklesIcon } from "../components/Icons";

export default function CataloguePanel({ activeView = "products", refreshSignal }) {
  const { isOnline } = useRealtime();
  const [statusMsg, setStatusMsg] = useState({ type: "", text: "" });

  // Products state
  const [products, setProducts] = useState([]);
  const [stats, setStats] = useState(null);
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkStock, setBulkStock] = useState("20");
  const [editingProduct, setEditingProduct] = useState(null);
  const [productStep, setProductStep] = useState(1);
  const [hasVariants, setHasVariants] = useState(false);
  const [imageFiles, setImageFiles] = useState([]);
  const [previewUrls, setPreviewUrls] = useState([]);
  const [activePreviewIdx, setActivePreviewIdx] = useState(0);
  const [draftVariants, setDraftVariants] = useState([]);
  const [inlineVariant, setInlineVariant] = useState({
    color_name: "",
    color_code: "#651E32",
    stock: "5",
    sku: ""
  });
  const [prodForm, setProdForm] = useState({
    name: "",
    category: "",
    ai_category_name: "",
    price: "",
    discount_price: "",
    available_stock: "10",
    description: "",
    occasion: "",
    gift_recipient: "any",
    target_gender: "all",
    target_age_group: "all",
    tags: "",
    is_featured: false,
    is_active: true
  });

  // Variants & Gallery modal for selected product
  const [variantProduct, setVariantProduct] = useState(null);
  const [variants, setVariants] = useState([]);
  const [gallery, setGallery] = useState([]);
  const [variantForm, setVariantForm] = useState({
    color_name: "",
    color_code: "#651E32",
    stock: "5",
    sku: ""
  });

  // Categories state
  const [categories, setCategories] = useState([]);
  const [catForm, setCatForm] = useState({
    name: "",
    parent: "",
    description: "",
    display_order: "0",
    is_active: true,
    image_file: null
  });

  // Bulk import
  const [importFile, setImportFile] = useState(null);
  const [importResult, setImportResult] = useState(null);

  const loadData = useCallback(async () => {
    if (!isOnline) return;
    try {
      const [pRes, cRes] = await Promise.all([
        adminApi.getProducts({ search: search.trim() || undefined, page_size: 50 }),
        adminApi.getCategories()
      ]);
      setProducts(Array.isArray(pRes?.results) ? pRes.results : pRes || []);
      if (pRes?.stats) setStats(pRes.stats);
      setCategories(Array.isArray(cRes) ? cRes : []);
    } catch (err) {
      setStatusMsg({ type: "error", text: err.message });
    }
  }, [isOnline, search]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshSignal]);

  useEffect(() => {
    if (imageFiles.length > 0) {
      const urls = imageFiles.map((f) => URL.createObjectURL(f));
      setPreviewUrls(urls);
      setActivePreviewIdx(0);
      return () => urls.forEach((u) => URL.revokeObjectURL(u));
    }
    const existingMain = resolveMediaUrl(editingProduct?.main_image || "");
    const existingExtra = Array.isArray(editingProduct?.images)
      ? editingProduct.images.map((g) => resolveMediaUrl(g.image || "")).filter(Boolean)
      : [];
    const combined = [existingMain, ...existingExtra].filter(Boolean).slice(0, 3);
    setPreviewUrls(combined);
    setActivePreviewIdx(0);
    return undefined;
  }, [imageFiles, editingProduct]);

  const handleMagicFill = async () => {
    if (!prodForm.name.trim()) return;
    setStatusMsg({ type: "", text: "" });
    try {
      const res = await adminApi.generateAiMetadata({
        product_name: prodForm.name,
        description: prodForm.description
      });
      const md = res?.metadata || {};
      setProdForm((prev) => ({
        ...prev,
        description: md.description || prev.description,
        category: md.matched_category_id ? String(md.matched_category_id) : prev.category,
        ai_category_name: !md.matched_category_id ? md.category_name || "" : "",
        occasion: md.occasion || prev.occasion,
        gift_recipient: md.gift_recipient || prev.gift_recipient,
        target_gender: md.target_gender || prev.target_gender,
        target_age_group: md.target_age_group || prev.target_age_group,
        tags: Array.isArray(md.tags) ? md.tags.join(", ") : md.tags || prev.tags,
        price: md.suggested_regular_price ? String(md.suggested_regular_price) : prev.price,
        discount_price: md.suggested_discount_price
          ? String(md.suggested_discount_price)
          : prev.discount_price
      }));
      setStatusMsg({ type: "success", text: "AI Magic Fill populated metadata." });
    } catch (err) {
      setStatusMsg({ type: "error", text: err.message });
    }
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setStatusMsg({ type: "", text: "" });
    try {
      const fd = new FormData();
      fd.append("name", prodForm.name);
      if (prodForm.category) fd.append("category", prodForm.category);
      else if (prodForm.ai_category_name) fd.append("ai_category_name", prodForm.ai_category_name);
      fd.append("price", prodForm.price);
      if (prodForm.discount_price) fd.append("discount_price", prodForm.discount_price);
      fd.append("available_stock", prodForm.available_stock);
      fd.append("description", prodForm.description);
      fd.append("occasion", prodForm.occasion);
      fd.append("gift_recipient", prodForm.gift_recipient);
      fd.append("target_gender", prodForm.target_gender);
      fd.append("target_age_group", prodForm.target_age_group);
      fd.append("tags", prodForm.tags);
      fd.append("is_featured", String(prodForm.is_featured));
      fd.append("is_active", String(prodForm.is_active));
      if (hasVariants && draftVariants.length > 0) {
        fd.append(
          "variants_json",
          JSON.stringify(
            draftVariants.map((v, idx) => ({
              color_name: v.color_name,
              color_code: v.color_code || "#651E32",
              stock: Number(v.stock || 0),
              sku: v.sku || "",
              display_order: idx,
              is_active: true
            }))
          )
        );
      }
      if (imageFiles[0]) fd.append("main_image", imageFiles[0]);

      let saved;
      if (editingProduct) {
        saved = await adminApi.updateProduct(editingProduct.id, fd, true);
        setStatusMsg({ type: "success", text: `Updated ${prodForm.name}.` });
      } else {
        saved = await adminApi.createProduct(fd, true);
        setStatusMsg({ type: "success", text: `Created ${prodForm.name} & queued AI indexing.` });
      }

      if (saved?.id && imageFiles.length > 1) {
        for (const extraFile of imageFiles.slice(1, 3)) {
          const extraFd = new FormData();
          extraFd.append("image", extraFile);
          await adminApi.uploadProductImage(saved.id, extraFd);
        }
      }

      setEditingProduct(null);
      setProductStep(1);
      setHasVariants(false);
      setDraftVariants([]);
      setImageFiles([]);
      setProdForm({
        name: "",
        category: "",
        ai_category_name: "",
        price: "",
        discount_price: "",
        available_stock: "10",
        description: "",
        occasion: "",
        gift_recipient: "any",
        target_gender: "all",
        target_age_group: "all",
        tags: "",
        is_featured: false,
        is_active: true
      });
      loadData();
    } catch (err) {
      setStatusMsg({ type: "error", text: err.message });
    }
  };

  const openVariantGalleryModal = async (product) => {
    setVariantProduct(product);
    try {
      const [vRes, gRes] = await Promise.all([
        adminApi.getProductVariants(product.id),
        adminApi.getProductImages(product.id)
      ]);
      setVariants(Array.isArray(vRes) ? vRes : vRes?.results || []);
      setGallery(Array.isArray(gRes) ? gRes : gRes?.results || []);
    } catch (err) {
      setStatusMsg({ type: "error", text: err.message });
    }
  };

  const handleBulkAction = async (action) => {
    if (selectedIds.length === 0) return;
    setStatusMsg({ type: "", text: "" });
    try {
      await adminApi.bulkProductAction({
        action,
        product_ids: selectedIds,
        stock: action === "update_stock" ? Number(bulkStock) : undefined
      });
      setSelectedIds([]);
      setStatusMsg({ type: "success", text: `Bulk action "${action}" completed.` });
      loadData();
    } catch (err) {
      setStatusMsg({ type: "error", text: err.message });
    }
  };

  const flatCategories = [];
  const walkCats = (list, depth = 0) => {
    list.forEach((c) => {
      flatCategories.push({ ...c, depth });
      if (Array.isArray(c.children)) walkCats(c.children, depth + 1);
    });
  };
  walkCats(categories);

  return (
    <div className="form-grid">
      {statusMsg.text && (
        <div className={`inline-alert ${statusMsg.type}`}>{statusMsg.text}</div>
      )}

      {activeView === "products" && (
        <div className="form-grid">
          <div className="product-form-preview-layout">
            <form className="cream-panel form-grid" onSubmit={handleSaveProduct}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
                <h3>{editingProduct ? `Editing: ${editingProduct.name}` : "Add a New Product"}</h3>
                <div style={{ display: "flex", gap: "8px" }}>
                  <button type="button" className="btn-secondary" style={{ padding: "8px 14px", display: "inline-flex", alignItems: "center", gap: "6px" }} onClick={handleMagicFill}>
                    <SparklesIcon size={14} />
                    <span>AI Magic Fill</span>
                  </button>
                  {editingProduct && (
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ padding: "8px 14px" }}
                      onClick={() => {
                        setEditingProduct(null);
                        setProductStep(1);
                        setHasVariants(false);
                        setDraftVariants([]);
                        setImageFiles([]);
                      }}
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>
              </div>

              <div className="tab-bar" style={{ marginBottom: "8px" }}>
                {[
                  [1, "1. Details & Price"],
                  [2, "2. Stock & Colors"],
                  [3, "3. Photo & Publish"]
                ].map(([num, label]) => (
                  <button
                    type="button"
                    key={num}
                    className={`tab-btn${productStep === num ? " active" : ""}`}
                    onClick={() => setProductStep(num)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {productStep === 1 && (
                <div className="form-grid">
                  <div className="form-grid-2">
                    <div className="field-group">
                      <label className="field-label">Product Name *</label>
                      <input
                        className="mb-input"
                        type="text"
                        placeholder="e.g. Rose Gold Smartwatch"
                        required
                        value={prodForm.name}
                        onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">Category</label>
                      <select
                        className="mb-select"
                        value={prodForm.category}
                        onChange={(e) => setProdForm({ ...prodForm, category: e.target.value })}
                      >
                        <option value="">Choose category (or enter new below)</option>
                        {flatCategories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {"— ".repeat(c.depth)}
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="field-group">
                      <label className="field-label">Regular Price (INR) *</label>
                      <input
                        className="mb-input"
                        type="number"
                        placeholder="e.g. 2499"
                        required
                        value={prodForm.price}
                        onChange={(e) => setProdForm({ ...prodForm, price: e.target.value })}
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">Sale Price (optional)</label>
                      <input
                        className="mb-input"
                        type="number"
                        placeholder="Lower than regular price"
                        value={prodForm.discount_price}
                        onChange={(e) =>
                          setProdForm({ ...prodForm, discount_price: e.target.value })
                        }
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">Occasion (optional)</label>
                      <input
                        className="mb-input"
                        type="text"
                        placeholder="e.g. Birthday, Anniversary"
                        value={prodForm.occasion}
                        onChange={(e) => setProdForm({ ...prodForm, occasion: e.target.value })}
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label">New Category Name (optional)</label>
                      <input
                        className="mb-input"
                        type="text"
                        placeholder="Auto-creates if none selected"
                        value={prodForm.ai_category_name}
                        onChange={(e) =>
                          setProdForm({ ...prodForm, ai_category_name: e.target.value })
                        }
                      />
                    </div>
                  </div>

                  <div className="field-group">
                    <label className="field-label">Product Description</label>
                    <textarea
                      className="mb-textarea"
                      rows={2}
                      placeholder="Describe materials, packaging, and ideal recipient..."
                      value={prodForm.description}
                      onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })}
                    />
                  </div>

                  <div style={{ display: "flex", justifyContent: "flex-end" }}>
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => setProductStep(2)}
                    >
                      Next: Stock &amp; Colors →
                    </button>
                  </div>
                </div>
              )}

              {productStep === 2 && (
                <div className="form-grid">
                  <div className="field-group">
                    <label className="field-label">Does this product come in multiple colors?</label>
                    <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className={!hasVariants ? "btn-primary" : "btn-secondary"}
                        style={{ padding: "10px 16px", fontSize: "13px" }}
                        onClick={() => setHasVariants(false)}
                      >
                        No — Single Product
                      </button>
                      <button
                        type="button"
                        className={hasVariants ? "btn-primary" : "btn-secondary"}
                        style={{ padding: "10px 16px", fontSize: "13px" }}
                        onClick={() => setHasVariants(true)}
                      >
                        Yes — Add Color Variants
                      </button>
                    </div>
                  </div>

                  {!hasVariants ? (
                    <div className="field-group">
                      <label className="field-label">Available Stock *</label>
                      <input
                        className="mb-input"
                        type="number"
                        min="0"
                        placeholder="e.g. 15"
                        required
                        value={prodForm.available_stock}
                        onChange={(e) =>
                          setProdForm({ ...prodForm, available_stock: e.target.value })
                        }
                      />
                    </div>
                  ) : (
                    <div className="panel-card form-grid" style={{ padding: "16px" }}>
                      <div className="form-grid-2">
                        <div className="field-group">
                          <label className="field-label">Color / Finish Name</label>
                          <input
                            className="mb-input"
                            type="text"
                            placeholder="e.g. Rose Gold, Burgundy"
                            value={inlineVariant.color_name}
                            onChange={(e) =>
                              setInlineVariant({ ...inlineVariant, color_name: e.target.value })
                            }
                          />
                        </div>
                        <div className="form-grid-2">
                          <div className="field-group">
                            <label className="field-label">Color Swatch</label>
                            <input
                              className="mb-input"
                              type="color"
                              style={{ height: "45px", padding: "4px" }}
                              value={inlineVariant.color_code}
                              onChange={(e) =>
                                setInlineVariant({ ...inlineVariant, color_code: e.target.value })
                              }
                            />
                          </div>
                          <div className="field-group">
                            <label className="field-label">Stock</label>
                            <input
                              className="mb-input"
                              type="number"
                              min="0"
                              value={inlineVariant.stock}
                              onChange={(e) =>
                                setInlineVariant({ ...inlineVariant, stock: e.target.value })
                              }
                            />
                          </div>
                        </div>
                      </div>

                      <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                        <input
                          className="mb-input"
                          style={{ flex: 1, minWidth: "160px" }}
                          type="text"
                          placeholder="SKU (optional)"
                          value={inlineVariant.sku}
                          onChange={(e) =>
                            setInlineVariant({ ...inlineVariant, sku: e.target.value })
                          }
                        />
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ padding: "11px 16px" }}
                          onClick={() => {
                            if (!inlineVariant.color_name.trim()) return;
                            setDraftVariants((prev) => [
                              ...prev,
                              { ...inlineVariant, color_name: inlineVariant.color_name.trim() }
                            ]);
                            setInlineVariant({
                              color_name: "",
                              color_code: "#651E32",
                              stock: "5",
                              sku: ""
                            });
                          }}
                        >
                          + Add Color
                        </button>
                      </div>

                      {draftVariants.length > 0 && (
                        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                          {draftVariants.map((v, idx) => (
                            <span key={`${v.color_name}-${idx}`} className="tag-chip">
                              <span
                                className="variant-dot"
                                style={{ background: v.color_code || "#651E32" }}
                              />
                              {v.color_name} ({v.stock})
                              <button
                                type="button"
                                style={{
                                  background: "none",
                                  color: "var(--burgundy)",
                                  fontWeight: 700
                                }}
                                onClick={() =>
                                  setDraftVariants((prev) => prev.filter((_, i) => i !== idx))
                                }
                              >
                                ×
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <div style={{ display: "flex", justifyContent: "space-between", gap: "10px" }}>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => setProductStep(1)}
                    >
                      ← Back
                    </button>
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => setProductStep(3)}
                    >
                      Next: Photo &amp; Publish →
                    </button>
                  </div>
                </div>
              )}

              {productStep === 3 && (
                <div className="form-grid">
                  <div className="field-group">
                    <label className="field-label">
                      Product Photos ({imageFiles.length}/3 selected — max 3 images, 10MB each)
                    </label>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={imageFiles.length >= 3}
                      onChange={(e) => {
                        const picked = Array.from(e.target.files || []);
                        if (!picked.length) return;
                        setImageFiles((prev) => [...prev, ...picked].slice(0, 3));
                        e.target.value = "";
                      }}
                    />
                    <span className="field-hint">
                      Image 1 is used as the Main Card Photo. Images 2 &amp; 3 appear in the product gallery.
                    </span>
                  </div>

                  {previewUrls.length > 0 && (
                    <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                      {previewUrls.map((url, idx) => (
                        <div
                          key={`${url}-${idx}`}
                          style={{
                            position: "relative",
                            width: "92px",
                            border: activePreviewIdx === idx ? "2px solid var(--burgundy)" : "1px solid #ddd"
                          }}
                        >
                          <img
                            src={url}
                            alt={`Product ${idx + 1}`}
                            style={{ height: "92px", objectFit: "cover", cursor: "pointer" }}
                            onClick={() => setActivePreviewIdx(idx)}
                          />
                          <span
                            style={{
                              position: "absolute",
                              bottom: 2,
                              left: 2,
                              background: "rgba(0,0,0,0.65)",
                              color: "#fff",
                              fontSize: "10px",
                              padding: "1px 5px"
                            }}
                          >
                            {idx === 0 ? "Main" : `#${idx + 1}`}
                          </span>
                          {imageFiles.length > 0 && (
                            <button
                              type="button"
                              style={{
                                position: "absolute",
                                top: 2,
                                right: 2,
                                background: "var(--burgundy)",
                                color: "#fff",
                                padding: "1px 6px",
                                fontSize: "11px"
                              }}
                              onClick={() =>
                                setImageFiles((prev) => prev.filter((_, i) => i !== idx))
                              }
                            >
                              ×
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="field-group">
                    <label className="field-label">Search Tags (optional)</label>
                    <input
                      className="mb-input"
                      type="text"
                      placeholder="Comma separated (e.g. luxury, watch, gift)"
                      value={prodForm.tags}
                      onChange={(e) => setProdForm({ ...prodForm, tags: e.target.value })}
                    />
                  </div>

                  <div style={{ display: "flex", gap: "18px", alignItems: "center", flexWrap: "wrap" }}>
                    <label style={{ display: "flex", gap: "6px", alignItems: "center", fontSize: "14px" }}>
                      <input
                        type="checkbox"
                        checked={prodForm.is_featured}
                        onChange={(e) => setProdForm({ ...prodForm, is_featured: e.target.checked })}
                      />
                      Featured on Storefront
                    </label>
                    <label style={{ display: "flex", gap: "6px", alignItems: "center", fontSize: "14px" }}>
                      <input
                        type="checkbox"
                        checked={prodForm.is_active}
                        onChange={(e) => setProdForm({ ...prodForm, is_active: e.target.checked })}
                      />
                      Visible / Active
                    </label>
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", gap: "10px", marginTop: "8px" }}>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => setProductStep(2)}
                    >
                      ← Back
                    </button>
                    <button type="submit" className="btn-primary">
                      {editingProduct ? "Save Product Changes" : "Create & Publish Product"}
                    </button>
                  </div>
                </div>
              )}
            </form>

          {(() => {
            const previewStock =
              hasVariants && draftVariants.length > 0
                ? draftVariants.reduce((sum, v) => sum + Number(v.stock || 0), 0)
                : Number(prodForm.available_stock || 0);
            const previewPrice = Number(prodForm.price || 0);
            const previewDiscount = Number(prodForm.discount_price || 0);
            const hasDiscount = previewDiscount > 0 && previewPrice > 0 && previewDiscount < previewPrice;
            const stockClass = previewStock <= 0 ? "out" : previewStock <= 5 ? "low" : "";
            const stockLabel =
              previewStock <= 0
                ? "Out of Stock"
                : previewStock <= 5
                  ? `Only ${previewStock} left`
                  : "In Stock";

            return (
              <div className="preview-panel">
                <div className="preview-panel-label">Storefront Card Preview</div>
                <div className="product-card">
                  <span className={`stock-badge ${stockClass}`}>{stockLabel}</span>
                  <button
                    type="button"
                    className="wishlist-btn"
                    style={{ display: "inline-flex", alignItems: "center", justifyContent: "center" }}
                    aria-label="Wishlist preview"
                  >
                    <HeartIcon size={16} />
                  </button>

                  {previewUrls[activePreviewIdx] || previewUrls[0] ? (
                    <img
                      src={previewUrls[activePreviewIdx] || previewUrls[0]}
                      alt={prodForm.name || "Product preview"}
                      style={{ height: "320px" }}
                    />
                  ) : (
                    <div className="preview-placeholder-img">
                      Upload up to 3 product images to preview here
                    </div>
                  )}

                  {previewUrls.length > 1 && (
                    <div style={{ display: "flex", gap: "6px", marginTop: "8px" }}>
                      {previewUrls.map((url, idx) => (
                        <button
                          key={`${url}-thumb-${idx}`}
                          type="button"
                          style={{
                            width: "48px",
                            height: "48px",
                            padding: 0,
                            marginTop: 0,
                            background: "#fff",
                            border: activePreviewIdx === idx ? "2px solid var(--burgundy)" : "1px solid #ddd"
                          }}
                          onClick={() => setActivePreviewIdx(idx)}
                        >
                          <img src={url} alt="" style={{ height: "100%", objectFit: "cover" }} />
                        </button>
                      ))}
                    </div>
                  )}

                  <h3>{prodForm.name.trim() || "Your Product Name"}</h3>

                  {hasVariants && draftVariants.length > 0 && (
                    <div className="variant-dots">
                      {draftVariants.map((v, idx) => (
                        <span
                          key={`${v.color_name}-${idx}`}
                          className="variant-dot"
                          style={{ background: v.color_code || "#651E32" }}
                          title={`${v.color_name} (${v.stock} in stock)`}
                        />
                      ))}
                    </div>
                  )}

                  <div className="price">
                    ₹{(hasDiscount ? previewDiscount : previewPrice).toFixed(2)}
                    {hasDiscount && <span>₹{previewPrice.toFixed(2)}</span>}
                  </div>

                  <button type="button" disabled={previewStock <= 0}>
                    {previewStock <= 0 ? "Out of Stock" : "Add To Bag"}
                  </button>

                  <div className="card-secondary-row">
                    <button type="button">Quick View</button>
                    <button type="button">Compare</button>
                  </div>
                </div>
              </div>
            );
          })()}
          </div>

          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", alignItems: "center" }}>
            <input
              className="mb-input"
              style={{ flex: 1, minWidth: "220px" }}
              type="text"
              placeholder="Filter products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {selectedIds.length > 0 && (
              <>
                <button type="button" className="btn-secondary" style={{ padding: "8px 12px" }} onClick={() => handleBulkAction("activate")}>
                  Activate ({selectedIds.length})
                </button>
                <button type="button" className="btn-secondary" style={{ padding: "8px 12px" }} onClick={() => handleBulkAction("deactivate")}>
                  Deactivate
                </button>
                <input
                  className="mb-input"
                  style={{ width: "80px", padding: "8px" }}
                  type="number"
                  value={bulkStock}
                  onChange={(e) => setBulkStock(e.target.value)}
                />
                <button type="button" className="btn-secondary" style={{ padding: "8px 12px" }} onClick={() => handleBulkAction("update_stock")}>
                  Set Stock
                </button>
                <button type="button" className="btn-secondary" style={{ padding: "8px 12px" }} onClick={() => handleBulkAction("delete")}>
                  Delete
                </button>
              </>
            )}
          </div>

          <div className="data-table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>
                    <input
                      type="checkbox"
                      checked={products.length > 0 && selectedIds.length === products.length}
                      onChange={(e) =>
                        setSelectedIds(e.target.checked ? products.map((p) => p.id) : [])
                      }
                    />
                  </th>
                  <th>Name</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Active</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(p.id)}
                        onChange={(e) =>
                          setSelectedIds((prev) =>
                            e.target.checked ? [...prev, p.id] : prev.filter((id) => id !== p.id)
                          )
                        }
                      />
                    </td>
                    <td>{p.name}</td>
                    <td>{p.category_name || p.category}</td>
                    <td>₹{p.price}</td>
                    <td>{p.available_stock}</td>
                    <td>{p.is_active ? "Yes" : "No"}</td>
                    <td style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ padding: "5px 10px", fontSize: "12px" }}
                        onClick={() => {
                          const existingVariants = Array.isArray(p.variants) ? p.variants : [];
                          setEditingProduct(p);
                          setProductStep(1);
                          setHasVariants(existingVariants.length > 0);
                          setDraftVariants(existingVariants);
                          setImageFiles([]);
                          setProdForm({
                            name: p.name || "",
                            category: String(p.category || ""),
                            ai_category_name: "",
                            price: String(p.price || ""),
                            discount_price: p.discount_price ? String(p.discount_price) : "",
                            available_stock: String(p.available_stock ?? 0),
                            description: p.description || "",
                            occasion: p.occasion || "",
                            gift_recipient: p.gift_recipient || "any",
                            target_gender: p.target_gender || "all",
                            target_age_group: p.target_age_group || "all",
                            tags: p.tags || "",
                            is_featured: Boolean(p.is_featured),
                            is_active: Boolean(p.is_active)
                          });
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ padding: "5px 10px", fontSize: "12px" }}
                        onClick={() => openVariantGalleryModal(p)}
                      >
                        Variants &amp; Gallery
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ padding: "5px 10px", fontSize: "12px" }}
                        onClick={async () => {
                          await adminApi.deleteProduct(p.id);
                          loadData();
                        }}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeView === "categories" && (
        <div className="form-grid-2" style={{ alignItems: "start" }}>
          <form
            className="cream-panel form-grid"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                const fd = new FormData();
                fd.append("name", catForm.name);
                if (catForm.parent) fd.append("parent", catForm.parent);
                fd.append("description", catForm.description);
                fd.append("display_order", catForm.display_order);
                fd.append("is_active", String(catForm.is_active));
                if (catForm.image_file) fd.append("image", catForm.image_file);
                await adminApi.createCategory(fd, true);
                setCatForm({
                  name: "",
                  parent: "",
                  description: "",
                  display_order: "0",
                  is_active: true,
                  image_file: null
                });
                setStatusMsg({ type: "success", text: "Category created." });
                loadData();
              } catch (err) {
                setStatusMsg({ type: "error", text: err.message });
              }
            }}
          >
            <h3>Create Category</h3>
            <input
              className="mb-input"
              type="text"
              placeholder="Category Name"
              required
              value={catForm.name}
              onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
            />
            <select
              className="mb-select"
              value={catForm.parent}
              onChange={(e) => setCatForm({ ...catForm, parent: e.target.value })}
            >
              <option value="">Top-Level Category</option>
              {flatCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {"— ".repeat(c.depth)}
                  {c.name}
                </option>
              ))}
            </select>
            <textarea
              className="mb-textarea"
              rows={2}
              placeholder="Description"
              value={catForm.description}
              onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
            />
            <input
              type="file"
              accept="image/*"
              onChange={(e) =>
                setCatForm({ ...catForm, image_file: e.target.files?.[0] || null })
              }
            />
            <button type="submit" className="btn-primary">
              Save Category
            </button>
          </form>

          <div className="panel-card form-grid">
            <h3>Category Hierarchy</h3>
            {flatCategories.map((c) => (
              <div
                key={c.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "8px 0",
                  paddingLeft: `${c.depth * 18}px`,
                  borderBottom: "1px solid #f0ece4"
                }}
              >
                <span>
                  {c.name} <small style={{ color: "var(--grey)" }}>({c.product_count ?? 0} items)</small>
                </span>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ padding: "4px 10px", fontSize: "12px" }}
                  onClick={async () => {
                    try {
                      await adminApi.deleteCategory(c.id);
                      loadData();
                    } catch (err) {
                      setStatusMsg({ type: "error", text: err.message });
                    }
                  }}
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeView === "bulk-import" && (
        <form
          className="cream-panel form-grid"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!importFile) return;
            try {
              const fd = new FormData();
              fd.append("file", importFile);
              const res = await adminApi.bulkImportProducts(fd, true);
              setImportResult(res);
              setStatusMsg({ type: "success", text: `Import job #${res.job_id} queued.` });
            } catch (err) {
              setStatusMsg({ type: "error", text: err.message });
            }
          }}
        >
          <h3>Bulk Product Import (CSV / XLSX / XLSM, max 8MB, 1–1000 rows)</h3>
          <input
            type="file"
            accept=".csv,.xlsx,.xlsm"
            onChange={(e) => setImportFile(e.target.files?.[0] || null)}
          />
          <button type="submit" className="btn-primary" style={{ justifySelf: "start" }}>
            Upload &amp; Enqueue
          </button>
          {importResult && (
            <div className="inline-alert">
              Job #{importResult.job_id} · Accepted: {importResult.accepted} · Errors:{" "}
              {(importResult.row_errors || []).length}
            </div>
          )}
        </form>
      )}

      {variantProduct && (
        <div
          className="backend-modal-backdrop"
          onClick={(e) => e.target === e.currentTarget && setVariantProduct(null)}
        >
          <div className="backend-modal-card" style={{ maxWidth: "720px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "16px" }}>
              <h3 style={{ color: "var(--burgundy)", fontSize: "26px" }}>
                {variantProduct.name} — Variants &amp; Gallery
              </h3>
              <button
                type="button"
                style={{ background: "none", fontSize: "24px" }}
                onClick={() => setVariantProduct(null)}
              >
                ×
              </button>
            </div>

            <form
              className="cream-panel form-grid"
              style={{ marginBottom: "18px" }}
              onSubmit={async (e) => {
                e.preventDefault();
                await adminApi.createVariant(variantProduct.id, {
                  ...variantForm,
                  stock: Number(variantForm.stock)
                });
                setVariantForm({ color_name: "", color_code: "#651E32", stock: "5", sku: "" });
                openVariantGalleryModal(variantProduct);
                loadData();
              }}
            >
              <strong>Add Color Variant</strong>
              <div className="form-grid-2">
                <input
                  className="mb-input"
                  placeholder="Color Name"
                  required
                  value={variantForm.color_name}
                  onChange={(e) => setVariantForm({ ...variantForm, color_name: e.target.value })}
                />
                <input
                  className="mb-input"
                  type="color"
                  value={variantForm.color_code}
                  onChange={(e) => setVariantForm({ ...variantForm, color_code: e.target.value })}
                />
                <input
                  className="mb-input"
                  type="number"
                  placeholder="Stock"
                  required
                  value={variantForm.stock}
                  onChange={(e) => setVariantForm({ ...variantForm, stock: e.target.value })}
                />
                <input
                  className="mb-input"
                  placeholder="SKU (optional)"
                  value={variantForm.sku}
                  onChange={(e) => setVariantForm({ ...variantForm, sku: e.target.value })}
                />
              </div>
              <button type="submit" className="btn-primary" style={{ justifySelf: "start" }}>
                Add Variant
              </button>
            </form>

            <div className="form-grid" style={{ marginBottom: "20px" }}>
              {variants.map((v) => (
                <div
                  key={v.id}
                  className="panel-card"
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px" }}
                >
                  <span>
                    <span
                      className="variant-dot"
                      style={{ display: "inline-block", background: v.color_code, marginRight: "8px" }}
                    />
                    {v.color_name} (Stock: {v.stock})
                  </span>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ padding: "4px 10px", fontSize: "12px" }}
                    onClick={async () => {
                      await adminApi.deleteVariant(v.id);
                      openVariantGalleryModal(variantProduct);
                      loadData();
                    }}
                  >
                    Delete
                  </button>
                </div>
              ))}
            </div>

            <div>
              <strong>Product Gallery ({gallery.length}/2 extra · max 3 images total)</strong>
              <div style={{ marginTop: "8px", marginBottom: "10px" }}>
                <input
                  type="file"
                  accept="image/*"
                  disabled={gallery.length >= 2}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file || gallery.length >= 2) return;
                    const fd = new FormData();
                    fd.append("image", file);
                    await adminApi.uploadProductImage(variantProduct.id, fd);
                    openVariantGalleryModal(variantProduct);
                  }}
                />
              </div>
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                {gallery.map((g) => (
                  <div key={g.id} style={{ position: "relative", width: "90px" }}>
                    <img src={g.image} alt={g.alt_text || ""} style={{ height: "90px", objectFit: "cover" }} />
                    <button
                      type="button"
                      style={{
                        position: "absolute",
                        top: 2,
                        right: 2,
                        background: "var(--burgundy)",
                        color: "#fff",
                        padding: "2px 6px",
                        fontSize: "11px"
                      }}
                      onClick={async () => {
                        await adminApi.deleteProductImage(g.id);
                        openVariantGalleryModal(variantProduct);
                      }}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

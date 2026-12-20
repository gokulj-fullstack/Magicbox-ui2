import { useEffect, useState } from "react";
import { api } from "../api/endpoints";
import { useStore } from "../context/StoreContext";
import { useRealtime } from "../context/RealtimeContext";
import { CheckIcon } from "../components/Icons";

export default function ComparePage() {
  const { products, compareIds, toggleCompare, formatPrice, addToCart, navigate } = useStore();
  const { isOnline } = useRealtime();

  const [comparison, setComparison] = useState(null);
  const [differencesOnly, setDifferencesOnly] = useState(false);
  const [includeSummary, setIncludeSummary] = useState(true);
  const [variantMap, setVariantMap] = useState({});
  const [error, setError] = useState("");

  useEffect(() => {
    if (compareIds.length < 2) {
      setComparison(null);
      return;
    }
    let active = true;
    (async () => {
      setError("");
      if (!isOnline) {
        const selected = products.filter((p) => compareIds.includes(p.id));
        const rows = [
          {
            label: "Price",
            key: "price",
            values: selected.map((p) => formatPrice(p.price)),
            differs: new Set(selected.map((p) => p.price)).size > 1
          },
          {
            label: "Category",
            key: "category",
            values: selected.map((p) => p.category_name || "Curated Gift"),
            differs: new Set(selected.map((p) => p.category_name)).size > 1
          },
          {
            label: "Stock",
            key: "stock",
            values: selected.map((p) => `${p.available_stock} units`),
            differs: new Set(selected.map((p) => p.available_stock)).size > 1
          },
          {
            label: "Occasion",
            key: "occasion",
            values: selected.map((p) => p.occasion || "All Occasions"),
            differs: new Set(selected.map((p) => p.occasion)).size > 1
          }
        ];
        if (active) {
          setComparison({
            products: selected,
            rows,
            highlights: []
          });
        }
        return;
      }

      try {
        const data = await api.compareProducts({
          product_ids: compareIds,
          variant_ids: variantMap,
          include_summary: includeSummary
        });
        if (active) setComparison(data);
      } catch (err) {
        if (active) setError(err.message);
      }
    })();
    return () => {
      active = false;
    };
  }, [compareIds, variantMap, includeSummary, isOnline, products, formatPrice]);

  const rowsToRender = (comparison?.rows || []).filter((r) => !differencesOnly || r.differs);

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-header">
          <div>
            <h1>Compare Gifts</h1>
            <p className="page-subtitle">
              Select 2 to 4 products to compare specifications, pricing, and availability side by side.
            </p>
          </div>
          <div style={{ display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" }}>
            <label style={{ display: "flex", gap: "6px", alignItems: "center", fontSize: "14px" }}>
              <input
                type="checkbox"
                checked={differencesOnly}
                onChange={(e) => setDifferencesOnly(e.target.checked)}
              />
              Differences Only
            </label>
            <label style={{ display: "flex", gap: "6px", alignItems: "center", fontSize: "14px" }}>
              <input
                type="checkbox"
                checked={includeSummary}
                onChange={(e) => setIncludeSummary(e.target.checked)}
              />
              AI Summary
            </label>
          </div>
        </div>

        <div className="cream-panel" style={{ marginBottom: "28px" }}>
          <strong style={{ display: "block", marginBottom: "10px" }}>
            Quick Pick Products ({compareIds.length}/4 selected)
          </strong>
          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
            {products.slice(0, 8).map((p) => {
              const active = compareIds.includes(p.id);
              return (
                <button
                  type="button"
                  key={p.id}
                  className={active ? "btn-primary" : "btn-secondary"}
                  style={{ padding: "8px 14px", fontSize: "13px", display: "inline-flex", alignItems: "center", gap: "6px" }}
                  onClick={() => toggleCompare(p.id)}
                >
                  <span>{p.title}</span>
                  {active ? <CheckIcon size={13} /> : <span>+</span>}
                </button>
              );
            })}
          </div>
        </div>

        {error && <div className="inline-alert error">{error}</div>}

        {compareIds.length < 2 ? (
          <div className="panel-card">
            <p style={{ color: "var(--grey)" }}>
              Pick at least 2 products above or from the{" "}
              <a
                href="/collections"
                style={{ color: "var(--burgundy)", textDecoration: "underline" }}
                onClick={(e) => {
                  e.preventDefault();
                  navigate("/collections");
                }}
              >
                catalog
              </a>{" "}
              to compare.
            </p>
          </div>
        ) : (
          comparison && (
            <>
              {comparison.summary?.text && (
                <div className="inline-alert" style={{ marginBottom: "24px" }}>
                  <strong>AI Verdict:</strong> {comparison.summary.text}
                </div>
              )}

              <div className="compare-table-wrap">
                <table className="compare-table">
                  <thead>
                    <tr>
                      <th>Attribute</th>
                      {(comparison.products || []).map((p) => (
                        <th key={p.id}>
                          <div style={{ display: "grid", gap: "8px" }}>
                            <strong>{p.name || p.title}</strong>
                            <span>{formatPrice(p.effective_price ?? p.price)}</span>
                            {Array.isArray(p.variants) && p.variants.length > 0 && (
                              <select
                                className="mb-select"
                                value={variantMap[p.id] || ""}
                                onChange={(e) =>
                                  setVariantMap((prev) => ({
                                    ...prev,
                                    [p.id]: Number(e.target.value)
                                  }))
                                }
                              >
                                <option value="">Default Variant</option>
                                {p.variants.map((v) => (
                                  <option key={v.id} value={v.id}>
                                    {v.color_name}
                                  </option>
                                ))}
                              </select>
                            )}
                            <button
                              type="button"
                              className="btn-primary"
                              style={{ padding: "8px 12px", fontSize: "13px" }}
                              onClick={() => addToCart(p)}
                            >
                              Add To Bag
                            </button>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rowsToRender.map((row) => (
                      <tr key={row.key || row.label}>
                        <td>
                          <strong>{row.label}</strong>
                        </td>
                        {(row.values || []).map((val, idx) => (
                          <td key={idx}>{val ?? "—"}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )
        )}
      </div>
    </section>
  );
}

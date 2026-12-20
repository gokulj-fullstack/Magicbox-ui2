import {useRef} from "react";
import {compact,useMedia} from "../layout/AppShell";
import { useEffect, useState } from "react";
import { api } from "../api/endpoints";
import { normalizeProduct, useStore } from "../context/StoreContext";
import { useRealtime } from "../context/RealtimeContext";
import Products from "../components/Products";

export default function CatalogPage() {
  const { formatPrice, categories, products: fallbackProducts, route, navigate, compareIds } = useStore();
  const { isOnline, stockOverrides } = useRealtime();

  const phone = useMedia(compact);
  const sheet = useRef(null);
  useEffect(() => {
    if (phone && route.includes("filters=1")) sheet.current.showModal();
  },[phone,route]);
  const Filters = phone ? "dialog" : "aside";
  const initialCategory = new URLSearchParams(route.split("?")[1] || "").get("category") || "";

  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [search, setSearch] = useState("");
  const [semanticMode, setSemanticMode] = useState(false);
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [ordering, setOrdering] = useState("-created_at");
  const [page, setPage] = useState(1);

  const [items, setItems] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [suggestions, setSuggestions] = useState([]);

  useEffect(() => {
    const cat = new URLSearchParams(route.split("?")[1] || "").get("category") || "";
    setSelectedCategory(cat);
    setPage(1);
  }, [route]);

  useEffect(() => {
    if (!isOnline || search.trim().length < 2) {
      setSuggestions([]);
      return undefined;
    }
    const t = setTimeout(async () => {
      try {
        const res = await api.autocompleteProducts(search.trim());
        setSuggestions(Array.isArray(res) ? res : res?.results || []);
      } catch {
        setSuggestions([]);
      }
    }, 220);
    return () => clearTimeout(t);
  }, [search, isOnline]);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoadFailed(false);
      if (!isOnline) {
        setLoading(false);
        let filtered = [...fallbackProducts];
        if (selectedCategory) {
          filtered = filtered.filter((p) =>
            String(p.category_name || "").toLowerCase().includes(selectedCategory.toLowerCase()) ||
            String(p.slug || "").includes(selectedCategory)
          );
        }
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          filtered = filtered.filter((p) =>
            `${p.title} ${p.tags} ${p.occasion} ${p.category_name}`.toLowerCase().includes(q)
          );
        }
        if (minPrice) filtered = filtered.filter((p) => p.price >= Number(minPrice));
        if (maxPrice) filtered = filtered.filter((p) => p.price <= Number(maxPrice));
        if (inStockOnly) filtered = filtered.filter((p) => Number(p.available_stock) > 0);
        if (ordering === "price") filtered.sort((a, b) => a.price - b.price);
        if (ordering === "-price") filtered.sort((a, b) => b.price - a.price);
        if (ordering === "name") filtered.sort((a, b) => a.title.localeCompare(b.title));
        setItems(filtered);
        setTotalCount(filtered.length);
        setTotalPages(1);
        return;
      }

      setLoading(true);
      try {
        if (semanticMode && search.trim()) {
          const data = await api.aiSearch({
            query: search.trim(),
            filters: {
              category: selectedCategory || undefined,
              min_price: minPrice || undefined,
              max_price: maxPrice || undefined,
              in_stock: inStockOnly || undefined
            },
            limit: 20
          });
          if (!active) return;
          const list = (data?.results || []).map((r) => normalizeProduct(r.product || r));
          setItems(list);
          setTotalCount(list.length);
          setTotalPages(1);
        } else {
          const data = await api.getProducts({
            category: selectedCategory || undefined,
            include_descendants: selectedCategory ? "true" : undefined,
            search: search.trim() || undefined,
            min_price: minPrice || undefined,
            max_price: maxPrice || undefined,
            in_stock: inStockOnly ? "true" : undefined,
            ordering,
            page,
            page_size: 12,
            detail: "true"
          });
          if (!active) return;
          const results = Array.isArray(data?.results) ? data.results : [];
          setItems(prev => [...new Map([...(page===1?[]:prev),...results.map(normalizeProduct)].map(p=>[p.id,p])).values()]);
          setTotalCount(Number(data?.count ?? results.length));
          setTotalPages(Number(data?.total_pages ?? 1));
        }
      } catch {
        if (active) {
          setItems([]);
          setTotalCount(0);
          setTotalPages(1);
          setLoadFailed(true);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [
    isOnline,
    selectedCategory,
    search,
    semanticMode,
    minPrice,
    maxPrice,
    inStockOnly,
    ordering,
    page,
    fallbackProducts,
    retry
  ]);

  const liveItems = items.map((p) => {
    const ov = stockOverrides[p.id];
    return ov
      ? {
          ...p,
          available_stock:
            ov.available_stock !== undefined ? Number(ov.available_stock) : p.available_stock,
          stock_status: ov.stock_status || p.stock_status
        }
      : p;
  });

  return (
    <section className="page-section">
      <div className="container">
        <div className="page-header">
          <div>
            <h1 className="display-heading">Curated Collections</h1>
            <p className="page-subtitle">
              {!loadFailed && !loading && isOnline && `${totalCount} ${totalCount === 1 ? "gift" : "gifts"}`}
            </p>
          </div>

          {compareIds.length >= 2 && (
            <button
              type="button"
              className="btn-primary"
              onClick={() => navigate("/compare")}
            >
              Compare Selected ({compareIds.length})
            </button>
          )}
        </div>

        <div className="catalog-layout">
          {phone && <button className="filters" onClick={()=>sheet.current.showModal()}>Filter / Sort</button>}
          <Filters ref={sheet} className="catalog-sidebar" onClick={e=>{if(phone && e.target===e.currentTarget && e.clientY<e.currentTarget.getBoundingClientRect().top)e.currentTarget.close()}} aria-label="Filter and sort">
            {phone && <button className="apply" onClick={()=>sheet.current.close()}>Show results</button>}
              <select
                className="mb-select"
                aria-label="Sort gifts"
                value={ordering}
                onChange={(e) => {setPage(1); setOrdering(e.target.value)}}
              >
                <option value="-created_at">Newest First</option>
                <option value="price">Price: Low to High</option>
                <option value="-price">Price: High to Low</option>
                <option value="popular">Most Popular</option>
                <option value="name">Name (A-Z)</option>
              </select>
            <div>
              <h3>Categories</h3>
              <div className="category-list" style={{ marginTop: "12px" }}>
                <button
                  type="button"
                  className={`category-btn${!selectedCategory ? " active" : ""}`}
                  onClick={() => {
                    setSelectedCategory("");
                    setPage(1);
                  }}
                >
                  All Gifts
                </button>
                {categories.map((cat) => (
                  <div key={cat.id || cat.slug}>
                    <button
                      type="button"
                      className={`category-btn${selectedCategory === cat.slug ? " active" : ""}`}
                      onClick={() => {
                        setSelectedCategory(cat.slug);
                        setPage(1);
                      }}
                    >
                      {cat.name}
                    </button>
                    {Array.isArray(cat.children) &&
                      cat.children.map((child) => (
                        <button
                          type="button"
                          key={child.id || child.slug}
                          className={`category-btn${selectedCategory === child.slug ? " active" : ""}`}
                          style={{ paddingLeft: "22px", fontSize: "13px" }}
                          onClick={() => {
                            setSelectedCategory(child.slug);
                            setPage(1);
                          }}
                        >
                          ↳ {child.name}
                        </button>
                      ))}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3>Price Range</h3>
              <div className="form-grid-2" style={{ marginTop: "10px" }}>
                <input
                  className="mb-input"
                  type="number"
                  placeholder="Min"
                  value={minPrice}
                  onChange={(e) => {
                    setMinPrice(e.target.value);
                    setPage(1);
                  }}
                />
                <input
                  className="mb-input"
                  type="number"
                  placeholder="Max"
                  value={maxPrice}
                  onChange={(e) => {
                    setMaxPrice(e.target.value);
                    setPage(1);
                  }}
                />
              </div>
            </div>

            <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px" }}>
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => {
                  setInStockOnly(e.target.checked);
                  setPage(1);
                }}
              />
              In Stock Only
            </label>

            <button
              type="button"
              className="btn-secondary"
              onClick={() => {
                setSelectedCategory("");
                setSearch("");
                setMinPrice("");
                setMaxPrice("");
                setInStockOnly(false);
                setSemanticMode(false);
                setPage(1);
              }}
            >
              Clear Filters
            </button>
          </Filters>

          <div>
            <div className="catalog-toolbar">
              <div style={{ flex: 1, minWidth: "240px", position: "relative" }}>
                <input
                  className="mb-input"
                  type="text"
                  placeholder="Search gifts by occasion, recipient, or style..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                />
                {suggestions.length > 0 && (
                  <div className="autocomplete-box">
                    {suggestions.map((s) => (
                      <button
                        type="button"
                        key={s.id}
                        className="autocomplete-item"
                        onClick={() => {
                          setSuggestions([]);
                          navigate(`/products/${s.slug || s.id}`);
                        }}
                      >
                        <span>{s.name}</span>
                        <strong>{formatPrice(s.effective_price ?? s.price)}</strong>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "14px" }}>
                <input
                  type="checkbox"
                  checked={semanticMode}
                  onChange={(e) => {setPage(1); setSemanticMode(e.target.checked)}}
                />
                Search by occasion or recipient
              </label>


            </div>

            {loadFailed ? (
              <div className="inline-alert error" role="alert">
                We couldn’t load your results.{" "}
                <button type="button" className="btn-secondary" onClick={() => setRetry((n) => n + 1)}>Try again</button>
              </div>
            ) : !isOnline && !liveItems.length ? (
              <p role="status">Waiting for a connection to the store…</p>
            ) : loading && page===1 ? (
              <div role="status" aria-label="Loading gifts" className="product-grid">{Array.from({length:6},(_,i)=><div className="skeleton" key={i}/>)}</div>
            ) : liveItems.length === 0 ? (
              <div className="cream-panel">
                <p>No gifts matched your current filters.</p>
              </div>
            ) : (
              <Products items={liveItems} title="" />
            )}

            {page < totalPages && <button className="btn-secondary w-full" disabled={loading} onClick={()=>setPage(p=>p+1)}>{loading?"Loading?":"Load more"}</button>}
          </div>
        </div>
      </div>
    </section>
  );
}

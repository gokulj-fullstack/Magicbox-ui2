import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { api } from "../api/endpoints";
import { normalizeProduct, useStore } from "../context/StoreContext";
import { useRealtime } from "../context/RealtimeContext";

export default function SearchOverlay() {
  const {
    products,
    isSearchOpen,
    setIsSearchOpen,
    recentSearches,
    saveRecentSearch,
    addToCart,
    formatPrice,
    navigate
  } = useStore();
  const { isOnline } = useRealtime();

  const [query, setQuery] = useState("");
  const [matches, setMatches] = useState([]);
  const [searching, setSearching] = useState(false);
  const inputRef = useRef(null);
  const wrapperRef = useRef(null);

  useEffect(() => {
    if (!isSearchOpen) return undefined;

    if (wrapperRef.current) {
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) gsap.fromTo(
        wrapperRef.current,
        { y: -50, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.4, clearProps: "opacity,transform" }
      );
    }

    const focusTimer = setTimeout(() => {
      inputRef.current?.focus();
    }, 250);

    const onKeyDown = (e) => {
      if (e.key === "Escape") setIsSearchOpen(false);
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isSearchOpen, setIsSearchOpen]);

  useEffect(() => {
    const trimmed = query.trim();
    setSearching(false);
    if (!trimmed) {
      setMatches([]);
      return;
    }
    
    const localMatches = () => products.filter((p) =>
      [p.title, p.recipient, p.occasion, p.tags].join(" ").toLowerCase().includes(trimmed.toLowerCase())
    );
    if (!isOnline) {
      setMatches(localMatches());
      return;
    }
    
    let active = true;
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await api.aiSearch({ query: trimmed, limit: 8 });
        if (active) setMatches((res?.results || []).map((r) => normalizeProduct(r.product || r)));
      } catch {
        if (active) setMatches(localMatches());
      } finally {
        if (active) setSearching(false);
      }
    }, 260);
    
    return () => {
      active = false;
      clearTimeout(timer);
    };
    }, [query, isOnline, products]);

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && query.trim()) {
      saveRecentSearch(query);
    }
  };

  return (
    <div
      className={`search-overlay${isSearchOpen ? " active" : ""}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) setIsSearchOpen(false);
      }}
    >
      <div className="search-wrapper" ref={wrapperRef}>
        <div className="search-header">
          <input
            ref={inputRef}
            id="searchInput"
            type="text"
            placeholder={
              isOnline
                ? "Try “birthday gift for mom”"
                : "Search thoughtful gifts..."
            }
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
          />

          <button
            type="button"
            id="searchClose"
            aria-label="Close search"
            onClick={() => setIsSearchOpen(false)}
          >
            ×
          </button>
        </div>

        <div className="search-content">
          {recentSearches.length > 0 && (
            <div className="recent-searches">
              <h4>Recent Searches</h4>
              <div id="recentSearches">
                {recentSearches.map((term) => (
                  <button
                    key={term}
                    type="button"
                    className="recent-tag"
                    onClick={() => {
                      setQuery(term);
                      inputRef.current?.focus();
                    }}
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div id="searchResults" className="search-results">
            {searching && <div className="empty-search">Searching catalog...</div>}

            {!searching && query.trim() && matches.length === 0 && (
              <div className="empty-search">
                No gifts found matching &quot;{query.trim()}&quot;.
              </div>
            )}

            {matches.map((item) => (
              <div
                key={item.id}
                className="search-result-card"
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}
                onClick={() => {
                  saveRecentSearch(item.title);
                  setIsSearchOpen(false);
                  navigate(`/products/${item.slug || item.id}`);
                }}
              >
                <div>
                  <strong>{item.title}</strong>
                  <div>
                    {formatPrice(item.price)}
                    {item.category_name ? ` · ${item.category_name}` : ""}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-primary"
                  style={{ padding: "8px 14px", fontSize: "13px" }}
                  onClick={(e) => {
                    e.stopPropagation();
                    addToCart(item);
                    setIsSearchOpen(false);
                  }}
                >
                  Add To Bag
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

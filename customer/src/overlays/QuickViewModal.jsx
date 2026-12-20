import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useStore } from "../context/StoreContext";

export default function QuickViewModal() {
  const {
    quickViewProduct,
    setQuickViewProduct,
    formatPrice,
    addToCart,
    navigate
  } = useStore();

  const [selectedVariant, setSelectedVariant] = useState(null);
  const contentRef = useRef(null);

  useEffect(() => {
    if (!quickViewProduct) return undefined;

    const firstVar =
      Array.isArray(quickViewProduct.variants) && quickViewProduct.variants.length > 0
        ? quickViewProduct.variants.find((v) => Number(v.stock) > 0) ||
          quickViewProduct.variants[0]
        : null;
    setSelectedVariant(firstVar);

    if (contentRef.current) {
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) gsap.fromTo(
        contentRef.current,
        { opacity: 0, scale: 0.85, y: 40 },
        {
          opacity: 1,
          scale: 1,
          y: 0,
          duration: 0.45,
          clearProps: "opacity,transform"
        }
      );
    }

    const onKeyDown = (e) => {
      if (e.key === "Escape") setQuickViewProduct(null);
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [quickViewProduct, setQuickViewProduct]);

  const activeImage =
    selectedVariant?.images?.[0]?.image || quickViewProduct?.image || "";

  return (
    <div
      className={`quick-view-modal${quickViewProduct ? " active" : ""}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) setQuickViewProduct(null);
      }}
    >
      <div className="quick-view-content" ref={contentRef}>
        <button
          type="button"
          className="quick-view-close"
          aria-label="Close quick view"
          onClick={() => setQuickViewProduct(null)}
        >
          ×
        </button>

        {quickViewProduct && (
          <div className="quick-view-body">
            <div className="quick-view-grid">
              <div>
                <img loading="lazy" decoding="async" src={activeImage} alt={quickViewProduct.title} />
              </div>

              <div>
                <h2>{quickViewProduct.title}</h2>

                <div className="qv-price">{formatPrice(quickViewProduct.price)}</div>

                <p>
                  {quickViewProduct.description ||
                    "Thoughtfully curated premium gift selection from MAGIX BOX. Perfect for memorable occasions and elegant gifting experiences."}
                </p>

                {Array.isArray(quickViewProduct.variants) &&
                  quickViewProduct.variants.length > 0 && (
                    <div className="swatch-row">
                      {quickViewProduct.variants.map((v) => (
                        <button
                          type="button"
                          key={v.id}
                          className={`swatch-btn${
                            selectedVariant?.id === v.id ? " active" : ""
                          }`}
                          onClick={() => setSelectedVariant(v)}
                        >
                          <span
                            className="variant-dot"
                            style={{ background: v.color_code || "#292525" }}
                          />
                          <span>{v.color_name}</span>
                        </button>
                      ))}
                    </div>
                  )}

                <div className="qv-features">
                  <span>Premium Packaging</span>
                  <span>Gift Ready</span>
                  <span>Curated Selection</span>
                </div>

                <button
                  type="button"
                  className="qv-cart-btn"
                  onClick={() => {
                    addToCart(quickViewProduct, selectedVariant, 1);
                    setQuickViewProduct(null);
                  }}
                >
                  Add To Bag
                </button>

                <button
                  type="button"
                  className="btn-secondary"
                  style={{ width: "100%", marginTop: "10px" }}
                  onClick={() => {
                    const slug = quickViewProduct.slug || quickViewProduct.id;
                    setQuickViewProduct(null);
                    navigate(`/products/${slug}`);
                  }}
                >
                  View Full Details &amp; Reviews
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

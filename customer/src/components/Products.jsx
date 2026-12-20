import gsap from "gsap";
import { useStore } from "../context/StoreContext";
import { CheckIcon, HeartIcon } from "./Icons";

export default function Products({ items = null, title = "Beautiful Things,\nWorth Sharing." }) {
  const {
    products,
    wishlist,
    compareIds,
    toggleCompare,
    toggleWishlist,
    addToCart,
    formatPrice,
    setQuickViewProduct,
    navigate
  } = useStore();

  const displayItems = items || products.slice(0, 4);

  const handleWishlistClick = (e, product) => {
    e.stopPropagation();
    toggleWishlist(product);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) gsap.fromTo(
      e.currentTarget,
      { scale: 0.8, color: "#651E32" },
      { scale: 1.4, duration: 0.2, repeat: 1, yoyo: true }
    );
  };

  const handleAddToBag = (e, product) => {
    e.stopPropagation();
    const defaultVariant =
      Array.isArray(product.variants) && product.variants.length > 0
        ? product.variants.find((v) => Number(v.stock) > 0) || product.variants[0]
        : null;
    addToCart(product, defaultVariant, 1);
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) gsap.fromTo(
      e.currentTarget,
      { scale: 1 },
      { scale: 1.08, duration: 0.15, yoyo: true, repeat: 1 }
    );
  };

  return (
    <section className="products" id="products">
      <div className="container">
        {title && (
          <h2 className="section-title" style={{ whiteSpace: "pre-line" }}>
            {title}
          </h2>
        )}

        <div className={"product-grid grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4" + (items ? "" : " rail")}>
          {displayItems.map((product) => {
            const isSaved = wishlist.some((item) => item.id === product.id);
            const isCompared = compareIds.includes(product.id);
            const stock = Number(product.available_stock ?? 0);
            const stockClass = stock <= 0 ? "out" : stock <= 5 ? "low" : "";
            const stockLabel =
              stock <= 0
                ? "Out of Stock"
                : stock <= 5
                  ? `Only ${stock} left`
                  : "In Stock";

            return (
              <div className="product-card flex min-w-0 flex-col" key={product.id}>
                <span className={`stock-badge ${stockClass}`}>{stockLabel}</span>

                <button
                  type="button"
                  className={`wishlist-btn${isSaved ? " active" : ""}`}
                  style={{ display: "inline-flex", alignItems: "center", justifyContent: "center" }}
                  aria-label={
                    isSaved
                      ? `Remove ${product.title} from wishlist`
                      : `Add ${product.title} to wishlist`
                  }
                  onClick={(e) => handleWishlistClick(e, product)}
                >
                  <HeartIcon filled={isSaved} size={16} />
                </button>

                <img loading="lazy" decoding="async" className="aspect-[4/5] object-cover"
                  src={product.image}
                  alt={product.title}
                  role="link" tabIndex={0} onKeyDown={e=>{if(e.key==="Enter")e.currentTarget.click()}}
                  style={{ cursor: "pointer" }}
                  onClick={() => navigate(`/products/${product.slug || product.id}`)}
                />

                <h3
                  style={{ cursor: "pointer" }}
                  onClick={() => navigate(`/products/${product.slug || product.id}`)}
                >
                  {product.title}
                </h3>

                {Array.isArray(product.variants) && product.variants.length > 0 && (
                  <div className="variant-dots" title="Available color variants">
                    {product.variants.map((v) => (
                      <span
                        key={v.id}
                        className="variant-dot"
                        style={{ background: v.color_code || "#292525" }}
                        title={`${v.color_name} (${v.stock} in stock)`}
                      />
                    ))}
                  </div>
                )}

                <div className="price">
                  {formatPrice(product.price)}{" "}
                  {product.compareAtPrice && (
                    <span>{formatPrice(product.compareAtPrice)}</span>
                  )}
                </div>

                <button
                  type="button"
                  disabled={stock <= 0}
                  style={stock <= 0 ? { opacity: 0.5, cursor: "not-allowed" } : undefined}
                  onClick={(e) => handleAddToBag(e, product)}
                >
                  {stock <= 0 ? "Out of Stock" : "Add To Bag"}
                </button>

                <div className="card-secondary-row">
                  <button
                    type="button"
                    onClick={() => setQuickViewProduct(product)}
                  >
                    Quick View
                  </button>
                  <button
                    type="button"
                    className={isCompared ? "active" : ""}
                    style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "5px" }}
                    onClick={() => toggleCompare(product.id)}
                  >
                    {isCompared ? (
                      <>
                        Compared <CheckIcon size={13} />
                      </>
                    ) : (
                      "Compare"
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

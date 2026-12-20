import { useState } from "react";
import ShoppingPage, { StoreLink } from "../components/ShoppingPage";
import { HeartIcon } from "../components/Icons";
import { useStore } from "../context/StoreContext";
import { useRealtime } from "../context/RealtimeContext";

function SavedGift({ product }) {
  const { formatPrice, removeWishlist, addToCart } = useStore();
  const { stockOverrides } = useRealtime();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const { id, title, price, image, variants = [] } = product;
  const original = Number(product.compareAtPrice ?? product.original_price);
  const variant = variants.find(v => Number(v.stock) > 0);
  const stock = stockOverrides[id]?.available_stock ?? product.available_stock;
  const available = (stock == null || stock > 0) && (!variants.length || !!variant);
  const href = "/products/" + (product.slug || id);

  async function remove() {
    setPending(true);
    if (!await removeWishlist(id)) {
      setError(true);
      setPending(false);
    }
  }

  return (
    <article className="saved-gift">
      <StoreLink href={href} className="saved-photo">
        <img src={image} alt={title} loading="lazy" decoding="async"/>
      </StoreLink>
      <button className="unsave" aria-label={"Remove " + title + " from Wishlist"}
        title="Remove from Wishlist" disabled={pending} onClick={remove}>
        <HeartIcon filled size={19}/>
      </button>
      <div className="saved-info">
        <span className={available ? "available" : "unavailable"}>{available ? "In stock" : "Out of stock"}</span>
        <h2><StoreLink href={href} title={title}>{title}</StoreLink></h2>
        <div className="saved-prices">
          <strong>{formatPrice(price)}</strong>
          {original > price && <>
            <s>{formatPrice(original)}</s>
            <span>{Math.round(100 * (original - price) / original)}% off</span>
          </>}
        </div>
        {error && <p role="alert">Unable to remove this gift. Please try again.</p>}
        <button className="shop-primary" disabled={!available}
          onClick={() => addToCart(product, variant || null, 1)}>Add to Cart</button>
        <StoreLink className="shop-text" href={href}>View Product</StoreLink>
      </div>
    </article>
  );
}

export default function WishlistPage() {
  const { wishlist, products } = useStore();
  return (
    <ShoppingPage saved>
      <div className="saved-grid">
        {wishlist.map(item => <SavedGift key={item.id} product={products.find(p => p.id === item.id) || item}/>)}
      </div>
    </ShoppingPage>
  );
}

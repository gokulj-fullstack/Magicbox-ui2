import { useEffect, useState } from "react";
import { api } from "../api/endpoints";
import { useStore } from "../context/StoreContext";
import { useAuth } from "../context/AuthContext";
import { useRealtime } from "../context/RealtimeContext";
import ShoppingPage, { StoreLink } from "../components/ShoppingPage";
import { HeartIcon } from "../components/Icons";

function CartLine({ item }) {
  const { products, wishlist, formatPrice, increaseQuantity, decreaseQuantity,
    removeCartItem, toggleWishlist } = useStore();
  const [moving, setMoving] = useState(false);
  const [error, setError] = useState("");
  const { id, variant_id: variant, title, quantity, price, image } = item;
  const href = "/products/" + (item.slug || id);
  const product = products.find(p => p.id === id);
  const stock = variant ? product?.variants?.find(v => v.id === variant)?.stock : product?.available_stock;
  const limit = stock ?? item.stockLimit;
  const saved = wishlist.some(p => p.id === id);

  async function moveToWishlist() {
    setMoving(true);
    setError("");
    const gift = product || {
      id, title, image, price, slug: item.slug, compareAtPrice: item.compareAtPrice,
      available_stock: limit,
      variants: variant ? [{ id: variant, stock: limit, color_name: item.color_name, images: [{image}] }] : []
    };
    if (saved || await toggleWishlist(gift, { requireSaved: true })) {
      removeCartItem(id, variant);
    } else {
      setError("We couldn't save this gift. It's still in your cart.");
      setMoving(false);
    }
  }

  return (
    <article className="bag-line">
      <StoreLink href={href} className="line-photo"><img src={image} alt={title} loading="lazy"/></StoreLink>
      <div className="line-info">
        <h2><StoreLink href={href}>{title}</StoreLink></h2>
        {item.color_name && <p>Finish: {item.color_name}</p>}
        <p>{formatPrice(price)} each</p>
      </div>
      <div className="line-controls">
        <div className="quantity-stepper" role="group" aria-label={title + " quantity"}>
          <button aria-label="Decrease quantity" disabled={moving || quantity <= 1}
            onClick={() => decreaseQuantity(id, variant)}>−</button>
          <output>{quantity}</output>
          <button aria-label="Increase quantity" disabled={moving || (limit != null && quantity >= limit)}
            onClick={() => increaseQuantity(id, variant)}>+</button>
        </div>
        <strong className="line-amount">{formatPrice(price * quantity)}</strong>
      </div>
      <div className="line-tools">
        <button disabled={moving} onClick={moveToWishlist}>
          <HeartIcon filled={saved}/>{moving ? "Saving…" : "Move to Wishlist"}
        </button>
        <button disabled={moving} onClick={() => removeCartItem(id, variant)}>Remove</button>
      </div>
      {error && <p role="alert">{error}</p>}
    </article>
  );
}

function OrderSummary() {
  const { cart, cartSubtotal, formatPrice, couponCode, setCouponCode, setIsCheckoutOpen } = useStore();
  const { isOnline } = useRealtime();
  const { isCustomer } = useAuth();
  const [input, setInput] = useState(couponCode);
  const [result, setResult] = useState(null);
  const [checking, setChecking] = useState(false);
  const [message, setMessage] = useState("");

  function payload(code) {
    return {
      items: cart.map(i => ({ product_id: i.id, variant_id: i.variant_id || null, quantity: i.quantity })),
      promo_code: code
    };
  }

  useEffect(() => {
    if (!isOnline) return;
    let active = true;
    api.calculateCart(payload(couponCode), isCustomer)
      .then(quote => { if (active) setResult({ cart, couponCode, quote }); })
      .catch(err => {
        if (active) setResult({ cart, couponCode, error: err.data?.errors?.stock || err.message });
      });
    return () => { active = false; };
  }, [cart, couponCode, isCustomer, isOnline]);

  async function apply(event) {
    event.preventDefault();
    const code = input.trim();
    if (couponCode) {
      setCouponCode("");
      setInput("");
      setMessage("");
      return;
    }
    if (!code || checking) return;
    setChecking(true);
    try {
      const response = await api.validateCoupon(payload(code), isCustomer);
      if (response?.valid === false || response?.is_valid === false) {
        setMessage(response.message || "This coupon is unavailable.");
      } else {
        setCouponCode(code);
        setMessage("");
      }
    } catch (err) {
      setMessage(err.message);
    } finally {
      setChecking(false);
    }
  }

  // Use the local subtotal while the server prices this exact cart revision.
  const current = isOnline && result?.cart === cart && result.couponCode === couponCode ? result : null;
  const quote = current?.quote;
  const tax = Number(quote?.tax_amount ?? quote?.tax ?? 0);
  const subtotal = quote?.original_subtotal ?? quote?.catalogue_subtotal ?? cartSubtotal;
  const discount = Number(quote?.total_discount ?? quote?.promo_discount ?? 0);

  return (
    <aside className="bag-summary" aria-label="Order summary">
      <h2>Order Summary</h2>
      <dl>
        <div><dt>Subtotal</dt><dd>{formatPrice(subtotal)}</dd></div>
        {discount > 0 && <div className="saving"><dt>Discount</dt><dd>−{formatPrice(discount)}</dd></div>}
        <div><dt>Shipping</dt><dd>{quote?.shipping_fee == null ? "At checkout" :
          Number(quote.shipping_fee) === 0 ? "Free" : formatPrice(quote.shipping_fee)}</dd></div>
        {tax > 0 && <div><dt>Tax</dt><dd>{formatPrice(tax)}</dd></div>}
      </dl>
      <form onSubmit={apply}>
        <input aria-label="Coupon code" placeholder="Coupon code" value={couponCode || input}
          disabled={!!couponCode || checking} onChange={e => { setInput(e.target.value); setMessage(""); }}/>
        <button disabled={checking || (!couponCode && (!input.trim() || !isOnline))}>
          {couponCode ? "Remove" : checking ? "Checking…" : "Apply"}
        </button>
      </form>
      {quote?.promo_error && <p role="alert">{quote.promo_error}</p>}
      {couponCode && !quote?.promo_error && <p role="status">Coupon {couponCode} selected</p>}
      {message && <p role="alert">{message}</p>}
      {current?.error && <p role="alert">{current.error}</p>}
      <div className="bag-total" aria-live="polite">
        <span>{quote ? "Total" : "Estimated total"}</span>
        <strong>{formatPrice(quote?.final_payable ?? cartSubtotal)}</strong>
      </div>
      <button className="shop-primary checkout-link" disabled={checking} onClick={() => setIsCheckoutOpen(true)}>
        Proceed to Checkout <span aria-hidden="true">→</span>
      </button>
      <StoreLink href="/collections" className="shop-text">Continue Shopping</StoreLink>
    </aside>
  );
}

export default function CartPage() {
  const { cart } = useStore();
  return (
    <ShoppingPage>
      <div className="bag-layout">
        <div className="bag-lines">
          {cart.map(item => <CartLine key={item.id + ":" + item.variant_id} item={item}/>)}
        </div>
        <OrderSummary/>
      </div>
    </ShoppingPage>
  );
}

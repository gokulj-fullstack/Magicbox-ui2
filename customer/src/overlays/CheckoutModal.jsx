import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { api } from "../api/endpoints";
import { useStore } from "../context/StoreContext";
import { useAuth } from "../context/AuthContext";
import { useRealtime } from "../context/RealtimeContext";
import { CheckIcon } from "../components/Icons";

function makeUuid() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export default function CheckoutModal() {
  const {
    cart,
    cartSubtotal,
    couponCode, setCouponCode,
    shopConfig,
    formatPrice,
    isCheckoutOpen,
    setIsCheckoutOpen,
    clearCart,
    saveGuestOrderReceipt,
    navigate
  } = useStore();
  const { isCustomer, customerUser } = useAuth();
  const { isOnline } = useRealtime();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState("");
  const [deliveryDates, setDeliveryDates] = useState([]);
  const [loyaltyAccount, setLoyaltyAccount] = useState(null);

  const [form, setForm] = useState({
    guest_name: "",
    guest_email: "",
    guest_phone: "",
    delivery_address: "",
    delivery_postal_code: "",
    add_gift_wrapping: false,
    add_greeting_card: false,
    greeting_card_message: "",
    gift_name: "",
    gift_message: "",
    is_scheduled_delivery: false,
    scheduled_delivery_date: "",
    loyalty_points_redeemed: 0,
    notes: ""
  });

  const [quote, setQuote] = useState(null);
  const [checkoutKey, setCheckoutKey] = useState(() => makeUuid());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdOrder, setCreatedOrder] = useState(null);

  const containerRef = useRef(null);

  useEffect(() => {
    if (!isCheckoutOpen) return undefined;
    setCreatedOrder(null);
    setError("");
    setCheckoutKey(makeUuid());

    if (containerRef.current) {
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) gsap.fromTo(
        containerRef.current,
        { y: 60, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.45, clearProps: "opacity,transform" }
      );
    }

    if (isOnline) {
      api
        .getDeliveryDates()
        .then((res) => setDeliveryDates(res?.dates || []))
        .catch(() => {});

      if (isCustomer) {
        api
          .getAddresses()
          .then((res) => {
            const list = Array.isArray(res) ? res : [];
            setAddresses(list);
            const def = list.find((a) => a.is_default) || list[0];
            if (def) setSelectedAddressId(String(def.id));
          })
          .catch(() => {});

        api
          .getLoyaltyMe()
          .then((res) => setLoyaltyAccount(res?.account || null))
          .catch(() => {});
      }
    }

    const onKeyDown = (e) => {
      if (e.key === "Escape" && !document.querySelector("#gift-panel[open]")) setIsCheckoutOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isCheckoutOpen, isOnline, isCustomer, setIsCheckoutOpen]);

  // Live authoritative pricing quote
  useEffect(() => {
    if (!isCheckoutOpen || !isOnline || cart.length === 0) {
      setQuote(null);
      return;
    }

    let active = true;
    setQuote(null);
    const chosenAddr = addresses.find((a) => String(a.id) === String(selectedAddressId));
    const postalCode = chosenAddr?.postal_code || form.delivery_postal_code;

    api
      .calculateCart(
        {
          items: cart.map((i) => ({
            product_id: i.id,
            variant_id: i.variant_id || null,
            quantity: i.quantity
          })),
          promo_code: couponCode.trim(),
          email: isCustomer ? customerUser?.email : form.guest_email.trim(),
          delivery_postal_code: postalCode,
          add_gift_wrapping: form.add_gift_wrapping,
          add_greeting_card: form.add_greeting_card,
          loyalty_points_redeemed: Number(form.loyalty_points_redeemed) || 0
        },
        isCustomer
      )
      .then(res => {if(active) setQuote(res)})
      .catch(err => {if(active) setQuote({error:err.data?.errors?.stock || err.message})});
    return () => {active=false};
  }, [
    isCheckoutOpen,
    isOnline,
    cart,
    addresses,
    selectedAddressId,
    form.delivery_postal_code,
    couponCode,
    form.guest_email,
    form.add_gift_wrapping,
    form.add_greeting_card,
    form.loyalty_points_redeemed,
    isCustomer,
    customerUser
  ]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    if (!isOnline) {
      setError("Your order hasn’t been placed. Reconnect and try again.");
      setSubmitting(false);
      return;
    }

    try {
      let recSessionId = null;
      try {
        const rec = JSON.parse(localStorage.getItem("magix-rec-session") || "null");
        recSessionId = rec?.id || null;
      } catch {
        // ignore
      }

      const payload = {
        checkout_key: checkoutKey,
        payment_method: "COD",
        coupon_code: couponCode.trim() || undefined,
        add_gift_wrapping: form.add_gift_wrapping,
        add_greeting_card: form.add_greeting_card,
        greeting_card_message: form.add_greeting_card ? form.greeting_card_message : "",
        gift_name: form.gift_name,
        gift_message: form.gift_message,
        is_scheduled_delivery: form.is_scheduled_delivery,
        scheduled_delivery_date: form.is_scheduled_delivery
          ? form.scheduled_delivery_date
          : null,
        loyalty_points_redeemed: isCustomer ? Number(form.loyalty_points_redeemed) || 0 : 0,
        recommendation_session_id: recSessionId || undefined,
        notes: form.notes,
        items_input: cart.map((i) => ({
          product: i.id,
          variant: i.variant_id || null,
          color_name: i.color_name || "",
          variant_image: i.image || "",
          quantity: i.quantity
        }))
      };

      if (isCustomer && selectedAddressId) {
        payload.saved_address_id = Number(selectedAddressId);
      } else {
        payload.delivery_address = form.delivery_address;
        payload.delivery_postal_code = form.delivery_postal_code;
      }

      if (!isCustomer) {
        payload.guest_name = form.guest_name;
        payload.guest_email = form.guest_email;
        payload.guest_phone = form.guest_phone;
      }

      const order = await api.createOrder(payload, isCustomer ? "customer" : null);
      if (order?.guest_access && order?.order_number) {
        saveGuestOrderReceipt(order.order_number, order.guest_access);
      }
      clearCart();
      setCreatedOrder(order);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const wrapFee = form.add_gift_wrapping ? Number(shopConfig.gift_wrapping_price || 0) : 0;
  const cardFee = form.add_greeting_card ? Number(shopConfig.greeting_card_price || 0) : 0;
  const fallbackShip =
    cartSubtotal >= Number(shopConfig.free_shipping_threshold || 999)
      ? 0
      : Number(shopConfig.standard_shipping_fee || 0);

  return (
    <div
      className={`checkout-modal${isCheckoutOpen ? " active" : ""}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) setIsCheckoutOpen(false);
      }}
    >
      <div className="checkout-container" ref={containerRef}>
        <button
          type="button"
          className="checkout-close"
          aria-label="Close checkout"
          onClick={() => setIsCheckoutOpen(false)}
        >
          ×
        </button>

        {createdOrder ? (
          <div className="checkout-success">
            <div className="success-icon">
              <CheckIcon size={36} />
            </div>
            <h2>Order Confirmed</h2>
            <p style={{ marginTop: "10px" }}>
              Order Number: <strong>{createdOrder.order_number}</strong> · Payment Method:{" "}
              <strong>COD</strong>
            </p>
            <div style={{ display: "flex", gap: "12px", justifyContent: "center", marginTop: "24px", flexWrap: "wrap" }}>
              {isOnline && (
                <button
                  type="button"
                  onClick={() => {
                    setIsCheckoutOpen(false);
                    navigate(`/orders/${createdOrder.order_number}`);
                  }}
                >
                  View Order Receipt
                </button>
              )}
              <button type="button" onClick={() => setIsCheckoutOpen(false)}>
                Continue Shopping
              </button>
            </div>
          </div>
        ) : (
          <div className="checkout-grid">
            <div className="checkout-form">
              <div className="checkout-badge">
                {isOnline ? "Cash on delivery" : "Checkout is unavailable. Your bag is saved."}
              </div>
              <h2>Checkout</h2>

              {error && (
                <div className="inline-alert error" style={{ marginBottom: "16px" }}>
                  {error}
                </div>
              )}

              <form id="checkoutForm" onSubmit={handleSubmit}>
                <h3>Address</h3>
                {!isCustomer && (
                  <>
                    <input autoComplete="name"
                      type="text"
                      placeholder="Full Name"
                      required
                      value={form.guest_name}
                      onChange={(e) => setForm({ ...form, guest_name: e.target.value })}
                    />
                    <input autoComplete="email"
                      type="email"
                      placeholder="Email Address"
                      required
                      value={form.guest_email}
                      onChange={(e) => setForm({ ...form, guest_email: e.target.value })}
                    />
                    <input autoComplete="tel"
                      type="tel"
                      placeholder="Phone Number (e.g. +919876543210)"
                      required
                      value={form.guest_phone}
                      onChange={(e) => setForm({ ...form, guest_phone: e.target.value })}
                    />
                  </>
                )}

                {isCustomer && addresses.length > 0 && (
                  <select
                    value={selectedAddressId}
                    onChange={(e) => setSelectedAddressId(e.target.value)}
                  >
                    <option value="">Enter a new delivery address below</option>
                    {addresses.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.full_name} — {a.address_line_1}, {a.city} ({a.postal_code})
                      </option>
                    ))}
                  </select>
                )}

                {(!isCustomer || !selectedAddressId) && (
                  <>
                    <input autoComplete="street-address"
                      type="text"
                      placeholder="Full Delivery Address"
                      required
                      value={form.delivery_address}
                      onChange={(e) => setForm({ ...form, delivery_address: e.target.value })}
                    />
                    <input autoComplete="postal-code"
                      type="text"
                      inputMode="numeric" maxLength={6}
                      placeholder="6-Digit PIN Code"
                      required
                      value={form.delivery_postal_code}
                      onChange={(e) => setForm({ ...form, delivery_postal_code: e.target.value })}
                    />
                  </>
                )}

                <h3>Delivery</h3><p>Shipping {formatPrice(quote?.shipping_fee ?? fallbackShip)}</p>
                {shopConfig.gift_wrapping_enabled && (
                  <label style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                    <input
                      type="checkbox"
                      checked={form.add_gift_wrapping}
                      onChange={(e) => setForm({ ...form, add_gift_wrapping: e.target.checked })}
                    />
                    Add Luxury Gift Wrapping (+{formatPrice(shopConfig.gift_wrapping_price)})
                  </label>
                )}

                {shopConfig.greeting_card_enabled && (
                  <>
                    <label style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                      <input
                        type="checkbox"
                        checked={form.add_greeting_card}
                        onChange={(e) => setForm({ ...form, add_greeting_card: e.target.checked })}
                      />
                      Add Personalised Greeting Card (+{formatPrice(shopConfig.greeting_card_price)})
                    </label>
                    {form.add_greeting_card && (
                      <input
                        type="text"
                        maxLength={shopConfig.greeting_card_max_chars || 250}
                        placeholder="Greeting card message"
                        value={form.greeting_card_message}
                        onChange={(e) =>
                          setForm({ ...form, greeting_card_message: e.target.value })
                        }
                      />
                    )}
                  </>
                )}

                {shopConfig.scheduled_delivery_enabled && deliveryDates.length > 0 && (
                  <>
                    <label style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                      <input
                        type="checkbox"
                        checked={form.is_scheduled_delivery}
                        onChange={(e) =>
                          setForm({ ...form, is_scheduled_delivery: e.target.checked })
                        }
                      />
                      Schedule Specific Delivery Date
                    </label>
                    {form.is_scheduled_delivery && (
                      <select
                        required
                        value={form.scheduled_delivery_date}
                        onChange={(e) =>
                          setForm({ ...form, scheduled_delivery_date: e.target.value })
                        }
                      >
                        <option value="">Choose available date</option>
                        {deliveryDates
                          .filter((d) => d.is_available)
                          .map((d) => (
                            <option key={d.date} value={d.date}>
                              {d.formatted || d.date} ({d.day_name})
                            </option>
                          ))}
                      </select>
                    )}
                  </>
                )}

                <input
                  type="text"
                  placeholder="Promo Code (optional)"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                />

                {isCustomer && shopConfig.loyalty_enabled && loyaltyAccount?.balance > 0 && (
                  <input
                    type="number"
                    min={0}
                    max={loyaltyAccount.balance}
                    placeholder={`Redeem Loyalty Points (Available: ${loyaltyAccount.balance})`}
                    value={form.loyalty_points_redeemed || ""}
                    onChange={(e) =>
                      setForm({ ...form, loyalty_points_redeemed: Number(e.target.value) || 0 })
                    }
                  />
                )}

                
                <h3>Payment</h3><p>Cash on delivery</p>
              </form>
            </div>

            <div className="order-summary">
              <h3>Order Summary</h3>
              {quote?.error && <p role="alert">{quote.error}</p>}

              <div className="summary-items">
                {cart.map((item) => (
                  <div className="summary-product" key={`${item.id}-${item.variant_id || "d"}`}>
                    <span>
                      {item.title}
                      {item.color_name ? ` (${item.color_name})` : ""} × {item.quantity}
                    </span>
                    <span>{formatPrice(item.price * item.quantity)}</span>
                  </div>
                ))}
              </div>

              <div className="summary-row">
                <span>Subtotal</span>
                <span>{formatPrice(quote?.catalogue_subtotal ?? cartSubtotal)}</span>
              </div>

              <div className="summary-row">
                <span>Shipping</span>
                <span>{formatPrice(quote?.shipping_fee ?? fallbackShip)}</span>
              </div>

              {(quote?.gift_wrapping_fee > 0 || wrapFee > 0) && (
                <div className="summary-row">
                  <span>Gift Wrapping</span>
                  <span>{formatPrice(quote?.gift_wrapping_fee ?? wrapFee)}</span>
                </div>
              )}

              {(quote?.greeting_card_fee > 0 || cardFee > 0) && (
                <div className="summary-row">
                  <span>Greeting Card</span>
                  <span>{formatPrice(quote?.greeting_card_fee ?? cardFee)}</span>
                </div>
              )}

              {quote?.promo_discount > 0 && (
                <div className="summary-row" style={{ color: "#047857" }}>
                  <span>Promo Discount</span>
                  <span>-{formatPrice(quote.promo_discount)}</span>
                </div>
              )}

              {quote?.loyalty_discount > 0 && (
                <div className="summary-row" style={{ color: "#047857" }}>
                  <span>Loyalty Discount</span>
                  <span>-{formatPrice(quote.loyalty_discount)}</span>
                </div>
              )}

              <div className="summary-row total">
                <span>Total Payable</span>
                <span>
                  {formatPrice(
                    quote?.final_payable ?? cartSubtotal + fallbackShip + wrapFee + cardFee
                  )}
                </span>
              </div>
            </div>
            <div className="pay"><strong>{formatPrice(quote?.final_payable ?? cartSubtotal + fallbackShip + wrapFee + cardFee)}</strong><button form="checkoutForm" type="submit" className="place-order-btn" disabled={submitting || !isOnline}>
                  {submitting ? "Placing Order..." : "Place COD order"}
                </button></div>
          </div>
        )}
      </div>
    </div>
  );
}

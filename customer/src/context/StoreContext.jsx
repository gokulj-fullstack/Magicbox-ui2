import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  CATEGORIES_FALLBACK,
  getShopSettings
} from "../data/storeData";
import { convert, destinations, loadRates } from "../api/markets";
import { api } from "../api/endpoints";
import { resolveMediaUrl } from "../api/client";
import { useAuth } from "./AuthContext";
import { useRealtime } from "./RealtimeContext";

const StoreContext = createContext(null);

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function normalizeProduct(raw) {
  if (!raw) return null;
  const price = Number(raw.price ?? 0);
  const discountPrice =
    raw.discount_price !== null && raw.discount_price !== undefined && raw.discount_price !== ""
      ? Number(raw.discount_price)
      : null;
  const effectivePrice =
    raw.effective_price !== undefined && raw.effective_price !== null
      ? Number(raw.effective_price)
      : discountPrice && discountPrice < price
        ? discountPrice
        : price;

  const mainImg = resolveMediaUrl(raw.main_image || raw.thumbnail || raw.image || "");
  const gallery = Array.isArray(raw.images)
    ? raw.images.map((img) => ({
        ...img,
        image: resolveMediaUrl(img.image || img.url || "")
      }))
    : [];

  const variants = Array.isArray(raw.variants)
    ? raw.variants.map((v) => ({
        ...v,
        images: Array.isArray(v.images)
          ? v.images.map((vi) => ({ ...vi, image: resolveMediaUrl(vi.image || "") }))
          : []
      }))
    : [];

  return {
    id: raw.id,
    name: raw.name || raw.title || "Curated Gift",
    title: raw.name || raw.title || "Curated Gift",
    slug: raw.slug || String(raw.id),
    description: raw.description || "",
    category: raw.category,
    category_name: raw.category_name || raw.category?.name || "",
    price: effectivePrice,
    original_price: price,
    compareAtPrice:
      discountPrice && discountPrice < price
        ? price
        : raw.compareAtPrice || null,
    discount_price: discountPrice,
    available_stock:
      raw.available_stock !== undefined ? Number(raw.available_stock) : raw.stock ?? 10,
    stock_status: raw.stock_status || "In Stock",
    image: mainImg || "/images/products/watch.webp",
    images: gallery,
    variants,
    average_rating: Number(raw.average_rating ?? raw.rating ?? 0),
    review_count: Number(raw.review_count ?? 0),
    recipient: raw.gift_recipient || raw.recipient || "any",
    occasion: raw.occasion || "",
    tags: raw.tags || "",
    is_featured: Boolean(raw.is_featured)
  };
}

export function StoreProvider({ children }) {
  const { isCustomer } = useAuth();
  const { isOnline, stockOverrides } = useRealtime();

  const [cart, setCart] = useState(() => readStorage("magix-cart", []));
  const [wishlist, setWishlist] = useState(() => readStorage("magix-wishlist", []));
  const [recentSearches, setRecentSearches] = useState(() =>
    readStorage("magix-recent-searches", [])
  );
  const [guestOrders, setGuestOrders] = useState(() =>
    readStorage("magix-guest-orders", [])
  );
  const [currency, setCurrency] = useState(
    () => localStorage.getItem("magix-currency") || "INR"
  );
  const [country, setCountry] = useState(
    () => {
      const saved = localStorage.getItem("magix-country");
      return (destinations.find(c => c.name === saved) || destinations.find(c => c.code === "IN")).name;
    }
  );

  const [rates, setRates] = useState({});
  const [rateStatus, setRateStatus] = useState("loading");

  useEffect(() => {
    let active = true;
    let timer;
    async function refresh() {
      clearTimeout(timer);
      try {
        const result = await loadRates();
        if (!active) return;
        setRates(result);
        setRateStatus("ready");
      } catch {
        if (!active) return;
        setRates({});
        setRateStatus("error");
      }
      timer = setTimeout(refresh, 300000);
    }
    refresh();
    window.addEventListener("online", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      clearTimeout(timer);
      window.removeEventListener("online", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  const currencies = ["INR", ...Object.keys(rates).sort()];
  const rateMessage = rateStatus === "loading" ? "Loading rates..." :
    rateStatus === "error" ? "Rates unavailable. Showing INR." :
    !currencies.includes(currency) ? "No current " + currency + " rate. Showing INR." : "";

  // Live bootstrapped store data
  const [shopConfig, setShopConfig] = useState(getShopSettings);
  const [categories, setCategories] = useState(CATEGORIES_FALLBACK);
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [compareIds, setCompareIds] = useState([]);

  // Route & overlays
  const [route, setRoute] = useState(() => window.location.pathname + window.location.search);
  const [couponCode, setCouponCode] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [countryToast, setCountryToast] = useState(null);
  const [bagNotice,setBagNotice] = useState("");
  const [bagPulseKey, setBagPulseKey] = useState(0);

  const toastTimerRef = useRef(null);

  const navigate = useCallback((to) => {
    if (!to) return;
    if (to.startsWith("#")) {
      const target = document.querySelector(to);
      if (target) {
        target.scrollIntoView({ behavior: "instant" });
      }
      return;
    }
    if (window.location.pathname + window.location.search !== to) {
      window.history.pushState({}, "", to);
    }
    setRoute(to);
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(window.location.pathname + window.location.search);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // Persist local preferences
  useEffect(() => {
    localStorage.setItem("magix-cart", JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    if (!isCustomer) {
      localStorage.setItem("magix-wishlist", JSON.stringify(wishlist));
    }
  }, [wishlist, isCustomer]);

  useEffect(() => {
    localStorage.setItem("magix-recent-searches", JSON.stringify(recentSearches));
  }, [recentSearches]);

  useEffect(() => {
    localStorage.setItem("magix-guest-orders", JSON.stringify(guestOrders));
  }, [guestOrders]);

  useEffect(() => {
    localStorage.setItem("magix-currency", currency);
  }, [currency]);

  useEffect(() => {
    localStorage.setItem("magix-country", country);
  }, [country]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Optional backend data for checkout and the catalog.
  useEffect(() => {
    if (!isOnline) return;
    let active = true;

    (async () => {
      const [cfgRes, catRes, prodRes] = await Promise.allSettled([
        api.getShopConfig(),
        api.getCategories({ tree: "true" }),
        api.getProducts({ page_size: 24, detail: "true" })
      ]);

      if (!active) return;

      if (cfgRes.status === "fulfilled" && cfgRes.value && typeof cfgRes.value === "object") {
        setShopConfig(getShopSettings(cfgRes.value));
      }
      if (catRes.status === "fulfilled" && Array.isArray(catRes.value)) {
        setCategories(catRes.value);
      }
      if (prodRes.status === "fulfilled") {
        const list = Array.isArray(prodRes.value?.results)
          ? prodRes.value.results
          : Array.isArray(prodRes.value)
            ? prodRes.value
            : [];
        setCatalogProducts(list.map(normalizeProduct));
      }
    })();

    return () => {
      active = false;
    };
  }, [isOnline]);

  // Sync customer wishlist & unread notifications when authenticated
  const refreshCustomerMeta = useCallback(async () => {
    if (!isOnline || !isCustomer) {
      setUnreadNotifications(0);
      return;
    }
    const [wishRes, notifRes] = await Promise.allSettled([
      api.getWishlist(),
      api.getUnreadNotificationCount()
    ]);

    if (wishRes.status === "fulfilled" && Array.isArray(wishRes.value)) {
      const normalized = wishRes.value
        .map((w) =>
          normalizeProduct({
            ...(w.product_details || {}),
            id: w.product || w.product_details?.id
          })
        )
        .filter(Boolean);
      setWishlist(normalized);
    }

    if (notifRes.status === "fulfilled" && notifRes.value) {
      setUnreadNotifications(Number(notifRes.value.unread_count || 0));
    }
  }, [isOnline, isCustomer]);

  useEffect(() => {
    refreshCustomerMeta();
  }, [refreshCustomerMeta]);

  // Apply real-time SSE stock overrides onto products
  const productsWithLiveStock = useMemo(() => catalogProducts.map((p) => {
    const ov = stockOverrides[p.id];
    return ov
      ? {
          ...p,
          available_stock:
            ov.available_stock !== undefined ? Number(ov.available_stock) : p.available_stock,
          stock_status: ov.stock_status || p.stock_status
        }
      : p;
  }), [catalogProducts, stockOverrides]);

  const convertPrice = (amount) => convert(amount, currency, rates);
  const formatPrice = (amount) => {
    const value = convertPrice(amount);
    if (value !== null && currency !== "INR") return currency + " " + value;
    const base = convert(amount, "INR", rates);
    return base === null ? "-" : "\u20b9" + base;
  };

  const addToCart = (product, variant = null, quantity = 1) => {
    const normalized = product.title ? product : normalizeProduct(product);
    const variantId = variant?.id ?? null;
    const limit = variant?.stock ?? normalized.available_stock;
    const current = cart.find(i=>i.id===normalized.id && (i.variant_id || null)===variantId);
    if (limit != null && (current?.quantity || 0)+quantity>Number(limit)) {
      setBagNotice("No more available");
      setBagPulseKey(k=>k+1);
      return;
    }
    setBagNotice("Added to cart");
    setCart((prev) => {
      const existing = prev.find(
        (item) => item.id === normalized.id && (item.variant_id || null) === variantId
      );
      if (existing) {
        return prev.map((item) =>
          item.id === normalized.id && (item.variant_id || null) === variantId
            ? { ...item, stockLimit:limit, quantity: item.quantity + quantity }
            : item
        );
      }
      return [
        ...prev,
        {
          id: normalized.id,
          slug: normalized.slug,
          title: normalized.title,
          price: normalized.price,
          compareAtPrice: normalized.compareAtPrice,
          image: variant?.images?.[0]?.image || normalized.image,
          variant_id: variantId, stockLimit:limit,
          color_name: variant?.color_name || "",
          quantity
        }
      ];
    });
    const photo = document.querySelector(".gallery img");
    const bag = document.querySelector(".header-actions [aria-label^=Cart]");
    if (photo && bag && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const target = bag.getBoundingClientRect();
      const ghost = new Image();
      ghost.src = variant?.images?.[0]?.image || normalized.image;
      ghost.style.cssText="position:fixed;left:45%;top:52%;width:3rem;height:3rem;border-radius:50%;z-index:9998;pointer-events:none";
      document.body.append(ghost);
      ghost.animate([{},{left:target.left+"px",top:target.top+"px",scale:".2",opacity:0}],{duration:420,easing:"ease-in"}).onfinish=()=>ghost.remove();
    }
    setBagPulseKey((k) => k + 1);
  };

  const increaseQuantity = (id, variantId = null) => {
    setCart((prev) =>
      prev.map((item) =>
        item.id === id && (item.variant_id || null) === variantId
          ? { ...item, quantity: Math.min(item.stockLimit ?? Infinity,item.quantity + 1) }
          : item
      )
    );
  };

  const decreaseQuantity = (id, variantId = null) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.id === id && (item.variant_id || null) === variantId
            ? { ...item, quantity: item.quantity - 1 }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeCartItem = (id, variantId = null) => {
    setCart(prev => prev.filter(item =>
      item.id !== id || (item.variant_id ?? null) !== variantId
    ));
  };

  useEffect(() => {
    if (!cart.length) setCouponCode("");
  }, [cart.length]);

  const clearCart = () => setCart([]);

  const toggleWishlist = async (product, { requireSaved = false } = {}) => {
    if (requireSaved && isCustomer && !isOnline) return false;
    const normalized = product.title ? product : normalizeProduct(product);
    if (isOnline && isCustomer) {
      try {
        const res = await api.toggleWishlistItem(normalized.id);
        setWishlist((prev) => {
          if (res.is_in_wishlist) {
            return prev.some((i) => i.id === normalized.id) ? prev : [...prev, normalized];
          }
          return prev.filter((i) => i.id !== normalized.id);
        });
        return res.is_in_wishlist;
      } catch {
        if (requireSaved) return false;
        // Fallback to local toggle on error
      }
    }
    setWishlist((prev) => {
      const exists = prev.some((item) => item.id === normalized.id);
      return exists
        ? prev.filter((item) => item.id !== normalized.id)
        : [...prev, normalized];
    });
    return true;
  };

  const removeWishlist = async (id) => {
    if (isCustomer && !isOnline) return false;
    if (isCustomer) {
      try {
        await api.removeWishlistItem(id);
      } catch {
        return false;
      }
    }
    setWishlist((prev) => prev.filter((item) => item.id !== id));
    return true;
  };

  const toggleCompare = (productId) => {
    setCompareIds((prev) => {
      if (prev.includes(productId)) {
        return prev.filter((id) => id !== productId);
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), productId];
      }
      return [...prev, productId];
    });
  };

  const saveRecentSearch = (term) => {
    const cleaned = term.trim();
    if (!cleaned) return;
    setRecentSearches((prev) =>
      [cleaned, ...prev.filter((item) => item.toLowerCase() !== cleaned.toLowerCase())].slice(
        0,
        6
      )
    );
  };

  const saveGuestOrderReceipt = (orderNumber, guestAccess) => {
    if (!orderNumber || !guestAccess) return;
    setGuestOrders((prev) => [
      { order_number: orderNumber, guest_access: guestAccess, created_at: new Date().toISOString() },
      ...prev.filter((o) => o.order_number !== orderNumber)
    ].slice(0, 10));
  };

  const changeCountry = (nextCountry) => {
    const match = destinations.find((c) => c.name === nextCountry);
    if (!match) return;
    setCountry(nextCountry);
    setCurrency(match.currency);
    setCountryToast(match);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setCountryToast(null), 3200);
  };

  const bagCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <StoreContext.Provider
      value={{
        route,
        navigate,
        shopConfig,
        currencies,
        rateMessage,
        setShopConfig,
        categories,
        products: productsWithLiveStock,
        cart,
        wishlist,
        recentSearches,
        guestOrders,
        compareIds,
        toggleCompare,
        setCompareIds,
        currency,
        setCurrency,
        country,
        changeCountry,
        countryToast,
        unreadNotifications,
        setUnreadNotifications,
        refreshCustomerMeta,
        bagCount,
        cartSubtotal,
        bagPulseKey, bagNotice,
        convertPrice,
        formatPrice,
        addToCart,
        increaseQuantity,
        decreaseQuantity,
        clearCart,
        toggleWishlist,
        removeWishlist,
        saveRecentSearch,
        saveGuestOrderReceipt,
        removeCartItem,
        couponCode,
        setCouponCode,
        isSearchOpen,
        setIsSearchOpen,
        isMobileMenuOpen,
        setIsMobileMenuOpen,
        isCheckoutOpen,
        setIsCheckoutOpen,
        quickViewProduct,
        setQuickViewProduct
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}

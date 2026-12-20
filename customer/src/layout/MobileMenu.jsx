import { useEffect, useRef } from "react";
import gsap from "gsap";
import { destinations } from "../api/markets";
import { NAV_LINKS } from "../data/storeData";
import { useStore } from "../context/StoreContext";
import { useAuth } from "../context/AuthContext";

export default function MobileMenu() {
  const {
    route, isMobileMenuOpen,
    setIsMobileMenuOpen, wishlist, bagCount,
    country,
    changeCountry,
    currency,
    currencies,
    rateMessage,
    setCurrency,
    navigate
  } = useStore();
  const { customerUser } = useAuth();

  useEffect(()=>setIsMobileMenuOpen(false),[route,setIsMobileMenuOpen]);
  const innerRef = useRef(null);

  useEffect(() => {
    if (!isMobileMenuOpen) return undefined;

    if (!matchMedia("(prefers-reduced-motion: reduce)").matches && innerRef.current) {
      gsap.fromTo(
        innerRef.current,
        { x: -320, opacity: 0 },
        { x: 0, opacity: 1, duration: 0.23, clearProps: "opacity,transform" }
      );
      const links = innerRef.current.querySelectorAll("nav a");
      if (links.length) {
        gsap.fromTo(
          links,
          { opacity: 0, x: -30 },
          {
            opacity: 1,
            x: 0,
            stagger: 0.08,
            delay: 0.15,
            clearProps: "opacity,transform"
          }
        );
      }
    }

    const onKeyDown = (e) => {
      if (e.key === "Escape") setIsMobileMenuOpen(false);
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isMobileMenuOpen, setIsMobileMenuOpen]);

  return (
    <div
      id="site-menu" className={`mobile-menu${isMobileMenuOpen ? " active" : ""}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) setIsMobileMenuOpen(false);
      }}
    >
      <div className="mobile-menu-inner" ref={innerRef}>
        <div className="mobile-top">
          <h2>MAGIX BOX</h2>
          <button
            type="button"
            className="mobile-close"
            aria-label="Close menu"
            onClick={() => setIsMobileMenuOpen(false)}
          >
            ×
          </button>
        </div>

        <nav>
          {[...NAV_LINKS,{label:"Cart ("+bagCount+")",href:"/cart"},{label:"Wishlist ("+wishlist.length+")",href:"/wishlist"},{label:"AI Curator",href:"/gift-finder"},{label:"Categories",href:"/collections?filters=1"}].map((item) => (
            <a
              key={item.label}
              href={item.href}
              onClick={(e) => {
                e.preventDefault();
                setIsMobileMenuOpen(false);
                navigate(item.href);
              }}
            >
              {item.label}
            </a>
          ))}
          <a
            href={customerUser ? "/account" : "/login"}
            onClick={(e) => {
              e.preventDefault();
              setIsMobileMenuOpen(false);
              navigate(customerUser ? "/account" : "/login");
            }}
          >
            {customerUser ? "My Account" : "Sign In / Register"}
          </a>
        </nav>

        <div className="mobile-selectors">
          <label htmlFor="mobile-country">Country</label>
          <select
            id="mobile-country"
            value={country}
            onChange={(e) => changeCountry(e.target.value)}
          >
            {destinations.map((c) => (
              <option key={c.code} value={c.name} title={c.currency + " " + c.symbol}>
                {c.flag} {c.name}
              </option>
            ))}
          </select>

          <label htmlFor="mobile-currency">Currency</label>
          <select
            id="mobile-currency"
            value={currencies.includes(currency) ? currency : "INR"}
            onChange={(e) => setCurrency(e.target.value)}
          >
            {currencies.map((code) => (
              <option key={code} value={code}>
                {code}
              </option>
            ))}
          </select>
            {rateMessage && <small role="status">{rateMessage}</small>}
        </div>
      </div>
    </div>
  );
}

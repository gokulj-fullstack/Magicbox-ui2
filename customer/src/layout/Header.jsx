import { HeartIcon } from "../components/Icons";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { destinations } from "../api/markets";
import { NAV_LINKS } from "../data/storeData";
import { useStore } from "../context/StoreContext";
import { useAuth } from "../context/AuthContext";

export default function Header() {
  const {
    wishlist,
    bagCount,
    bagPulseKey,
    currency,
    currencies,
    rateMessage,
    setCurrency,
    country,
    changeCountry,
    unreadNotifications,
    navigate,
    setIsSearchOpen,
    isMobileMenuOpen, setIsMobileMenuOpen
  } = useStore();

  const { customerUser } = useAuth();

  const [scrolled, setScrolled] = useState(false);
  const bagBtnRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches && bagPulseKey > 0 && bagBtnRef.current) {
      gsap.fromTo(
        bagBtnRef.current,
        { scale: 1 },
        { scale: 1.15, duration: 0.15, yoyo: true, repeat: 1 }
      );
    }
  }, [bagPulseKey]);

  const handleNavClick = (e, href) => {
    e.preventDefault();
    navigate(href);
  };

  return (
    <>
      <header
        className="header"
        id="top"
        style={{
          boxShadow: scrolled ? "0 10px 30px rgba(0,0,0,.08)" : "none"
        }}
      >
        <div className="container">
          <button
            type="button"
            className="mobile-toggle"
            aria-label="Open menu" aria-expanded={isMobileMenuOpen} aria-controls="site-menu"
            onClick={() => setIsMobileMenuOpen(true)}
          >
            <span />
            <span />
            <span />
          </button>

          <a
            href="/"
            className="logo"
            onClick={(e) => handleNavClick(e, "/")}
          >
            MAGIX BOX
          </a>

          <nav className="nav">
            {NAV_LINKS.map((item) => (
              <a
                key={item.label}
                href={item.href}
                onClick={(e) => handleNavClick(e, item.href)}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="header-icon-btn"
              aria-label="Search"
              title="Search"
              onClick={() => setIsSearchOpen(true)}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </button>

            <button className="header-icon-btn saved-icon" type="button"
              aria-label={`Wishlist, ${wishlist.length} saved`} onClick={() => navigate("/wishlist")}>
              <span className="hidden lg:inline">Wishlist ({wishlist.length})</span>
              <span className="lg:hidden"><HeartIcon size={20}/><b>{wishlist.length}</b></span>
            </button>

            <button
              className="cart-icon header-icon-btn" aria-label={"Cart, "+bagCount+" items"} ref={bagBtnRef}
              type="button"
              onClick={() => navigate("/cart")}
            >
              <span className="hidden lg:inline">Bag ({bagCount})</span>
              <svg className="lg:hidden" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                <path d="M4 8h16l1 13H3L4 8ZM8 9V6a4 4 0 0 1 8 0v3"/>
              </svg>
              <b className="lg:hidden">{bagCount}</b>
            </button>

            {customerUser ? (
              <button
                type="button"
                className="header-pill-btn"
                onClick={() => navigate("/account")}
              >
                {customerUser.name?.split(" ")[0] || "Account"}
                {unreadNotifications > 0 && (
                  <span className="header-badge">{unreadNotifications}</span>
                )}
              </button>
            ) : (
              <button
                type="button"
                className="header-pill-btn"
                onClick={() => navigate("/login")}
              >
                Sign In
              </button>
            )}

            <select
              className="currency-selector"
              aria-label="Select currency"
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

            <select
              className="country-selector"
              aria-label="Select country"
              value={country}
              onChange={(e) => changeCountry(e.target.value)}
            >
              {destinations.map((c) => (
                <option key={c.code} value={c.name} title={c.currency + " " + c.symbol}>
                  {c.flag} {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>

    </>
  );
}

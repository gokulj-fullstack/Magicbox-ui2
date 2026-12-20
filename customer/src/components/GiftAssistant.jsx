import { lazy, Suspense, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useStore } from "../context/StoreContext";
import { compact, useMedia } from "../layout/AppShell";
import GiftChatPanel from "./GiftChatPanel";
import "../styles/gift-assistant.css";

const GiftCurator = lazy(() => import("./GiftCurator"));

function RobotMark() {
  return (<>
        <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="2.2"
          strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M16 9V5M3 16v5m26-5v5"/>
          <circle cx="16" cy="4" r="2" fill="currentColor" stroke="none"/>
          <rect x="6" y="9" width="20" height="18" rx="6"/>
          <path d="M12 15v2m8-2v2m-7 5q3 2 6 0"/>
        </svg>
        <span className="gift-badge" aria-hidden="true">AI</span>
  </>);
}

export default function GiftAssistant({ slot, fullPage }) {
  const { route, isCheckoutOpen, isSearchOpen,
    isMobileMenuOpen, quickViewProduct, countryToast } = useStore();
  const mobile = useMedia(compact);
  const blocked = Boolean(fullPage || (isCheckoutOpen && !mobile) ||
    isSearchOpen || isMobileMenuOpen || quickViewProduct);
  const [open, setOpen] = useState(false);
  const launcher = useRef(null);

  useLayoutEffect(() => {
    setOpen(false);
  }, [route, blocked]);

  useLayoutEffect(() => {
    if (blocked || open || countryToast) return;
    const button = launcher.current;
    const footer = document.getElementById("footer");
    const target = isCheckoutOpen ? ".checkout-modal.active .pay" : ".purchase, .checkout-link";
    let action;

    function position() {
      const height = window.innerHeight;
      const limit = Math.max(0, height - button.offsetHeight - 104);
      const footerTop = isCheckoutOpen ? height : footer.getBoundingClientRect().top;
      let lift = Math.min(limit, Math.max(0, height - footerTop));
      if (mobile && action) {
        const rect = action.getBoundingClientRect();
        // The cart CTA scrolls with the page. Only move the launcher near it.
        const safeBottom = parseFloat(getComputedStyle(button).getPropertyValue("--foot")) || 0;
        const bottom = height - Math.max(lift, safeBottom) - 12;
        if (rect.height && rect.top < bottom + 12 && rect.bottom > bottom - button.offsetHeight - 12) {
          lift = Math.max(lift, height - rect.top);
        }
      }
      button.style.setProperty("--action-lift", lift + "px");
    }

    const resize = new ResizeObserver(position);
    resize.observe(document.body);
    function trackAction() {
      const next = mobile ? document.querySelector(target) : null;
      if (next === action) return;
      if (action) resize.unobserve(action);
      action = next;
      if (action) resize.observe(action);
      position();
    }
    // Lazy routes and the checkout success screen can replace the action.
    const changes = new MutationObserver(trackAction);
    if (mobile) changes.observe(document.getElementById("root"), { childList: true, subtree: true });
    trackAction();
    position();
    window.addEventListener("scroll", position, { passive: true, capture: true });
    window.addEventListener("resize", position);
    return () => {
      resize.disconnect();
      changes.disconnect();
      window.removeEventListener("scroll", position, true);
      window.removeEventListener("resize", position);
    };
  }, [blocked, open, mobile, route, isCheckoutOpen, countryToast]);

  return (
    <>
      <button type="button" className="gift-launcher" ref={launcher}
        hidden={blocked || Boolean(countryToast)} aria-label="Open AI Gift Finder chat assistant"
        aria-haspopup="dialog" aria-controls="gift-panel" aria-expanded={open}
        onClick={() => setOpen(true)}>
        <RobotMark />
        <span className="gift-tip" role="tooltip">Ask our AI Gift Finder</span>
      </button>
      <GiftChatPanel open={open} onClose={() => setOpen(false)} launcher={launcher} icon={<RobotMark />} />
      {slot && createPortal(
        <Suspense fallback={<p role="status">Loading Gift Finder...</p>}>
          <GiftCurator fullPage={fullPage} />
        </Suspense>, slot
      )}
    </>
  );
}

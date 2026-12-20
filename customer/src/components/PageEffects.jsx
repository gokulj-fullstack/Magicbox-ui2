import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

export default function PageEffects({ route = "/" }) {
  const overlayRef = useRef(null);

  // Initial intro overlay, Lenis smooth scroll, ripples
  useEffect(() => {
    if (overlayRef.current) {
      gsap.fromTo(
        overlayRef.current,
        { yPercent: 0, opacity: 1 },
        {
          yPercent: -100,
          duration: 0.85,
          ease: "power3.inOut",
          onComplete: () => {
            if (overlayRef.current) {
              overlayRef.current.style.display = "none";
            }
          }
        }
      );
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let lenis = null;
    let tickerCallback = null;

    if (!prefersReducedMotion) {
      lenis = new Lenis({
        duration: 1.2,
        smoothWheel: true,
        wheelMultiplier: 1,
        touchMultiplier: 1.5,
        infinite: false
      });

      lenis.on("scroll", ScrollTrigger.update);
      tickerCallback = (time) => {
        lenis.raf(time * 1000);
      };
      gsap.ticker.add(tickerCallback);
      gsap.ticker.lagSmoothing(0);
    }

    const onDocumentClick = (e) => {
      const btn = e.target.closest(".btn-primary, .btn-secondary");
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const circle = document.createElement("span");
      circle.className = "btn-ripple";
      circle.style.width = `${size}px`;
      circle.style.height = `${size}px`;
      circle.style.left = `${e.clientX - rect.left - size / 2}px`;
      circle.style.top = `${e.clientY - rect.top - size / 2}px`;
      btn.appendChild(circle);
      setTimeout(() => circle.remove(), 700);
    };

    document.addEventListener("click", onDocumentClick);

    return () => {
      if (tickerCallback) gsap.ticker.remove(tickerCallback);
      if (lenis) lenis.destroy();
      document.removeEventListener("click", onDocumentClick);
    };
  }, []);

  // Re-bind ScrollTrigger reveals cleanly on route change
  useEffect(() => {
    const pathname = route.split("?")[0];
    if (pathname !== "/") {
      ScrollTrigger.refresh();
      return undefined;
    }

    const ctx = gsap.context(() => {
      const heroTl = gsap.timeline();
      heroTl
        .fromTo(
          ".hero-label",
          { y: 24, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.65, clearProps: "opacity,transform" }
        )
        .fromTo(
          ".hero-title",
          { y: 60, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.85, clearProps: "opacity,transform" },
          "-=0.4"
        )
        .fromTo(
          ".hero-description",
          { y: 30, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.65, clearProps: "opacity,transform" },
          "-=0.5"
        )
        .fromTo(
          ".hero-buttons",
          { opacity: 0, y: 20 },
          { opacity: 1, y: 0, duration: 0.6, clearProps: "opacity,transform" },
          "-=0.4"
        );

      gsap.to(".hero-overlay-text", {
        y: -14,
        repeat: -1,
        duration: 3,
        yoyo: true,
        ease: "power1.inOut"
      });

      gsap.utils.toArray(".section-title").forEach((title) => {
        gsap.fromTo(
          title,
          { opacity: 0, y: 40 },
          {
            opacity: 1,
            y: 0,
            duration: 0.75,
            clearProps: "opacity,transform",
            scrollTrigger: { trigger: title, start: "top 95%", once: true }
          }
        );
      });

      gsap.fromTo(
        ".collection-card",
        { opacity: 0, y: 50 },
        {
          opacity: 1,
          y: 0,
          stagger: 0.08,
          duration: 0.75,
          clearProps: "opacity,transform",
          scrollTrigger: { trigger: ".collection-grid", start: "top 95%", once: true }
        }
      );

      gsap.fromTo(
        ".product-card",
        { opacity: 0, y: 50 },
        {
          opacity: 1,
          y: 0,
          stagger: 0.1,
          duration: 0.75,
          clearProps: "opacity,transform",
          scrollTrigger: { trigger: ".product-grid", start: "top 95%", once: true }
        }
      );

      gsap.fromTo(
        ".occasion-grid div",
        { opacity: 0, scale: 0.92 },
        {
          opacity: 1,
          scale: 1,
          stagger: 0.04,
          duration: 0.55,
          clearProps: "opacity,transform",
          scrollTrigger: { trigger: ".occasion-grid", start: "top 95%", once: true }
        }
      );
    });

    ScrollTrigger.refresh();
    const timer = setTimeout(() => ScrollTrigger.refresh(), 300);

    return () => {
      clearTimeout(timer);
      ctx.revert();
    };
  }, [route]);

  return (
    <div
      className="page-transition-overlay"
      ref={overlayRef}
      style={{ pointerEvents: "none" }}
    />
  );
}

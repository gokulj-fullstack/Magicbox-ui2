import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useStore } from "../context/StoreContext";

export default function CountryToast() {
  const { countryToast, rateMessage } = useStore();
  const toastRef = useRef(null);

  useEffect(() => {
    if (countryToast && toastRef.current) {
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches) gsap.fromTo(
        toastRef.current,
        { y: 50, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.4, clearProps: "opacity,transform" }
      );
    }
  }, [countryToast]);

  if (!countryToast) return null;

  return (
    <div className="country-toast" ref={toastRef}>
      <div>
        Shipping destination set to <strong>{countryToast.name}</strong>
      </div>
      <small>{rateMessage || ("Currency switched to " + countryToast.currency)}</small>
    </div>
  );
}

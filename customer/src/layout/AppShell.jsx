import { useEffect, useState } from "react";
import { useStore } from "../context/StoreContext";

export const compact = matchMedia("(max-width: 767px)");
export const reduced = matchMedia("(prefers-reduced-motion: reduce)");
export function useMedia(query) {
  const [matches, update] = useState(query.matches);
  useEffect(() => {
    const change = () => update(query.matches);
    query.addEventListener("change", change);
    return () => query.removeEventListener("change", change);
  }, [query]);
  return matches;
}

export default function AppShell() {
  const s = useStore();
  const [added, setAdded] = useState(false);
  useEffect(() => {
    if (!s.bagPulseKey) return;
    setAdded(true);
    const id = setTimeout(() => setAdded(false), 1800);
    return () => clearTimeout(id);
  }, [s.bagPulseKey]);

  useEffect(() => {
    const viewport = window.visualViewport;
    function adjust() {
      const inset = viewport ? innerHeight - viewport.height - viewport.offsetTop : 0;
      document.documentElement.style.setProperty("--keyboard", Math.max(0,inset)+"px");
      const field = document.activeElement;
      if (field.matches("input,textarea,select") && !field.closest(".composer"))
        requestAnimationFrame(() => field.scrollIntoView({block:"center",behavior:"instant"}));
    }
    viewport?.addEventListener("resize",adjust);
    document.addEventListener("focusin",adjust);
    return () => {
      viewport?.removeEventListener("resize",adjust);
      document.removeEventListener("focusin",adjust);
    };
  }, []);

  return added ? <div role="status" className="added">{s.bagNotice}</div> : null;
}

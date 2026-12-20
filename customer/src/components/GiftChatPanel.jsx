import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { api } from "../api/endpoints";
import { useAuth } from "../context/AuthContext";
import { normalizeProduct, useStore } from "../context/StoreContext";

const suggestions = [
  "Birthday gift for my mom",
  "Gadget gift for a friend under ₹500",
  "Anniversary gift under ₹2,000"
];

function newId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  // Mobile browsers can lack randomUUID on a local HTTP network.
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  return [...bytes].map((b, i) =>
    ([4, 6, 8, 10].includes(i) ? "-" : "") + b.toString(16).padStart(2, "0")
  ).join("");
}

class InvalidReply extends Error {}

function validSession(session) {
  return typeof session?.id === "string" && session.id.length > 0 &&
    Number.isInteger(session.revision) && session.revision >= 0;
}

function readReply(data) {
  if (typeof data?.reply !== "string" || !data.reply.trim() ||
      (data.products !== undefined && !Array.isArray(data.products))) {
    throw new InvalidReply("Invalid Curator reply or products field");
  }
  const products = (data.products || []).map(raw => {
    if (!raw?.id || typeof (raw.name || raw.title) !== "string" ||
        !Number.isFinite(Number(raw.effective_price ?? raw.discount_price ?? raw.price))) {
      throw new InvalidReply("Invalid Curator product");
    }
    return normalizeProduct(raw);
  });
  return { text: data.reply, products };
}

function GiftResults({ products, visit }) {
  const { formatPrice } = useStore();
  return (
    <div className="chat-results" role="group" aria-label="Suggested gifts">
      {products.map(product => (
        <button type="button" key={product.id} className="chat-product"
          aria-label={"View " + product.title + ", " + formatPrice(product.price)}
          onClick={() => visit("/products/" + encodeURIComponent(product.slug || product.id))}>
          <img loading="lazy" src={product.image} alt="" />
          <span>{product.title}</span>
          <strong>{formatPrice(product.price)}</strong>
        </button>
      ))}
    </div>
  );
}

export default function GiftChatPanel({ open, onClose, launcher, icon }) {
  const { customerUser, isCustomer, initializing } = useAuth();
  const { navigate, setIsCheckoutOpen } = useStore();
  const calm = useReducedMotion();
  const dialog = useRef(null);
  const input = useRef(null);
  const log = useRef(null);
  const pending = useRef(null);
  const session = useRef(null);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [failure, setFailure] = useState(null);
  const owner = customerUser?.id ?? customerUser?.email;

  // Keep the session in memory while closed, but never share a transcript across accounts.
  useLayoutEffect(() => {
    session.current = null;
    setMessages([]);
    setFailure(null);
    setLoading(false);
    if (!isCustomer) setDraft("");
    return () => {
      pending.current?.abort();
      pending.current = null;
    };
  }, [owner, isCustomer]);

  useLayoutEffect(() => {
    if (!open) return;
    const box = dialog.current;
    if (!box.open) box.showModal();
    input.current.focus({ preventScroll: true });
    const viewport = window.visualViewport;
    function fit() {
      box.style.setProperty("--visible-height", (viewport?.height || innerHeight) + "px");
      box.style.setProperty("--visible-top", (viewport?.offsetTop || 0) + "px");
    }
    fit();
    viewport?.addEventListener("resize", fit);
    viewport?.addEventListener("scroll", fit);
    return () => {
      viewport?.removeEventListener("resize", fit);
      viewport?.removeEventListener("scroll", fit);
    };
  }, [open]);

  useLayoutEffect(() => {
    if (!open) return;
    const field = input.current;
    field.style.height = "auto";
    field.style.height = field.scrollHeight + "px";
  }, [open, draft]);

  useEffect(() => {
    if (!open) return;
    const area = log.current;
    function latest() { area.scrollTop = area.scrollHeight; }
    latest();
    const observer = new ResizeObserver(latest);
    observer.observe(area);
    return () => observer.disconnect();
  }, [open, messages, loading, failure]);

  function visit(path) {
    onClose();
    setIsCheckoutOpen(false);
    navigate(path);
  }

  async function send(value, retry = null) {
    const message = value.slice(0, 300).trim();
    if (!message || initializing || pending.current) return;
    if (!isCustomer) {
      setDraft(message);
      visit("/login");
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;
    pending.current = controller;
    setLoading(true);
    setFailure(null);
    if (!retry) {
      setMessages(prev => [...prev, { mine: true, text: message }]);
      setDraft("");
    }
    input.current.focus({ preventScroll: true });

    // Reuse the exact request ID after a network failure so a lost reply is safe to replay.
    let body = retry?.body;
    try {
      if (!session.current) {
        const created = await api.createRecommendationSession({ shopping_intent: "gift" }, true, signal);
        if (signal.aborted) return;
        if (!validSession(created?.session)) throw new InvalidReply("Invalid Curator session");
        session.current = created.session;
      }
      body ??= { request_id: newId(), revision: session.current.revision, action: "message", message };
      const result = await api.submitRecommendationTurn(session.current.id, body, null, true, signal);
      if (signal.aborted) return;
      if (!validSession(result?.session) || result.session.id !== session.current.id) {
        throw new InvalidReply("Missing or mismatched Curator session");
      }
      const reply = readReply(result);
      session.current = result.session;
      setMessages(prev => [...prev, reply]);
    } catch (error) {
      if (signal.aborted) return;
      if (error.status === 409 && validSession(error.data?.session)) {
        session.current = error.data.session;
        body = null;
      } else if (error.status === 404 || error.status === 410) {
        session.current = null;
        body = null;
      }
      const invalid = error instanceof InvalidReply;
      if (invalid) console.error("AI Gift Finder received an unexpected response", error);
      setFailure({
        message, body,
        text: invalid ? "I couldn’t read that reply. Please try again." :
          "I couldn’t reach the gift finder. Please check your connection and try again."
      });
    } finally {
      if (pending.current === controller) {
        pending.current = null;
        setLoading(false);
      }
    }
  }

  return (
    <motion.dialog ref={dialog} id="gift-panel" className="gift-panel" role="dialog"
      aria-label="AI Gift Finder" aria-modal="true" data-lenis-prevent=""
      initial={false} animate={open ? {opacity: 1, y: 0} : {opacity: 0, y: calm ? 0 : 12}}
      transition={{duration: calm ? 0 : .16, ease: "easeOut"}}
      onAnimationComplete={() => {
        if (!open && dialog.current?.open) {
          dialog.current.close();
          launcher.current?.focus({ preventScroll: true });
        }
      }}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === dialog.current) onClose(); }}>
      <div className="chat-shell">
        <header className="gift-heading">
          <span className="chat-mark" aria-hidden="true">{icon}</span>
          <div><strong>AI Gift Finder</strong><small>AI assistant</small></div>
          <button type="button" aria-label="Close chat" onClick={onClose}>×</button>
        </header>
        <div className="chat-log" role="log" aria-label="Conversation" aria-live="polite" ref={log}>
          <p className="chat-bubble">Hi! Who’s the gift for? Tell me the occasion and your budget, and I’ll suggest a few gifts.</p>
          {!messages.length && <div className="chat-chips">
            {suggestions.map(text => <button type="button" key={text} disabled={initializing}
              onClick={() => send(text)}>{text}</button>)}
          </div>}
          {messages.map((item, index) => (
            <div className="chat-turn" key={index}>
              <p className={"chat-bubble" + (item.mine ? " mine" : "")}>{item.text}</p>
              {!!item.products?.length && <GiftResults products={item.products} visit={visit}/>}
            </div>
          ))}
          {loading && <div className="chat-bubble chat-typing" role="status" aria-label="AI assistant is typing">
            <i/><i/><i/>
          </div>}
          {failure && <div className="chat-bubble chat-error">
            <p>{failure.text}</p>
            <button type="button" onClick={() => send(failure.message, failure)}>Try again</button>
          </div>}
        </div>
        <form className="chat-compose composer" onSubmit={event => { event.preventDefault(); send(draft); }}>
          {!isCustomer && !initializing && <button className="chat-login" type="button" onClick={() => visit("/login")}>
            Sign in to send messages
          </button>}
          <div className="chat-entry">
            <textarea ref={input} rows={1} maxLength={300} value={draft} aria-label="Gift finder message"
              placeholder="Describe your gift…" onChange={e => setDraft(e.target.value.slice(0, 300))}
              onKeyDown={e => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  send(draft);
                }
              }}/>
            <button className="chat-send" aria-label="Send message" type="submit"
              disabled={loading || initializing || !draft.trim()}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 20V4m-7 7 7-7 7 7"/>
              </svg>
            </button>
          </div>
          <small>AI suggestions may not always be perfect. Check details before buying.</small>
        </form>
      </div>
    </motion.dialog>
  );
}

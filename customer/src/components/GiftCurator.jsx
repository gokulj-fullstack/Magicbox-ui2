import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api/endpoints";
import { normalizeProduct, useStore } from "../context/StoreContext";
import { useAuth } from "../context/AuthContext";
import { useRealtime } from "../context/RealtimeContext";
import { CheckIcon, HeartIcon, ThumbsDownIcon, ThumbsUpIcon } from "./Icons";

const GUEST_REC_KEY = "magix-rec-session";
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

export default function GiftCurator({ fullPage = false, floating = false }) {
  const { formatPrice, addToCart, navigate } = useStore();
  const { isCustomer } = useAuth();
  const { isOnline } = useRealtime();

  // Live stateful session
  const [session, setSession] = useState(null);
  const [guestToken, setGuestToken] = useState(null);
  const [turnData, setTurnData] = useState(null);
  const [messages,setMessages] = useState([]);
  const latestReply = useRef(null);
  useEffect(()=>{
    if ((fullPage || floating) && messages.length) latestReply.current?.scrollIntoView({block:"nearest"});
  },[messages,fullPage,floating]);
  const [chatInput, setChatInput] = useState("");
  const [answerInput, setAnswerInput] = useState("");
  const [multiChoice, setMultiChoice] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [savedItems, setSavedItems] = useState([]);
  const [showSaved, setShowSaved] = useState(false);
  const [showPrefs, setShowPrefs] = useState(false);
  const [prefs, setPrefs] = useState({ interests: [], styles: [], price_min: "", price_max: "" });
  const [feedbackMap, setFeedbackMap] = useState({});

  const displayedIdsRef = useRef(new Set());

  const initLiveSession = useCallback(async (shoppingIntent = "gift") => {
    if (!isOnline) return;
    setLoading(true);
    setError("");
    try {
      const savedGuest = (() => {
        try {
          return JSON.parse(localStorage.getItem(GUEST_REC_KEY) || "null");
        } catch {
          return null;
        }
      })();

      if (!isCustomer && savedGuest?.id && savedGuest?.guest_token) {
        try {
          const existing = await api.getRecommendationSession(
            savedGuest.id,
            savedGuest.guest_token,
            false
          );
          if (existing?.session) {
            setSession(existing.session);
            setGuestToken(savedGuest.guest_token);
            setLoading(false);
            return;
          }
        } catch {
          // Expired or invalid; create fresh session
        }
      }

      const res = await api.createRecommendationSession(
        { shopping_intent: shoppingIntent },
        isCustomer
      );
      setSession(res.session);
      setMessages([]); setTurnData(null);
      if (res.guest_token && !isCustomer) {
        setGuestToken(res.guest_token);
        localStorage.setItem(
          GUEST_REC_KEY,
          JSON.stringify({ id: res.session.id, guest_token: res.guest_token })
        );
      } else {
        setGuestToken(null);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [isOnline, isCustomer]);

  useEffect(() => {
    if (isOnline) {
      initLiveSession("gift");
    }
  }, [isOnline, initLiveSession]);

  const sendTurn = async (payload) => {
    if (!session) return;
    setLoading(true);
    setError("");
    try {
      const body = {
        request_id: makeUuid(),
        revision: session.revision,
        ...payload
      };
      const res = await api.submitRecommendationTurn(
        session.id,
        body,
        guestToken,
        isCustomer
      );
      setSession(res.session);
      setMessages(prev=>[
        ...(payload.action==="start"?[]:prev),
        ...(payload.message?[{mine:true,text:payload.message}]:[]),
        ...(res.reply?[{text:res.reply}]:[])
      ]);
      setTurnData(res);
      setAnswerInput("");
      setMultiChoice([]);

      // Track impressions for newly displayed products
      const items = res.products || [];
      const newEvents = [];
      items.forEach((item, idx) => {
        const key = `${item.id}:${item.feedback?.result_token || ""}`;
        if (!displayedIdsRef.current.has(key)) {
          displayedIdsRef.current.add(key);
          newEvents.push({
            event_id: makeUuid(),
            event_type: "product_displayed",
            session_id: res.session.id,
            product_id: item.id,
            result_token: item.feedback?.result_token || undefined,
            source: item.feedback?.source || "curator",
            position: idx + 1
          });
        }
      });
      if (newEvents.length > 0) {
        api.trackRecommendationEventsBatch(newEvents, guestToken, isCustomer).catch(() => {});
      }
    } catch (err) {
      if (err.status === 409 && err.data?.session) {
        setSession(err.data.session);
        setError("Session updated from another action. Please retry.");
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleFeedback = async (item, feedbackType) => {
    if (!session || !item.feedback?.result_token) return;
    try {
      await api.submitRecommendationFeedback(
        session.id,
        {
          product_id: item.id,
          feedback_type: feedbackType,
          result_token: item.feedback.result_token,
          idempotency_key: makeUuid()
        },
        guestToken,
        isCustomer
      );
      setFeedbackMap((prev) => ({
        ...prev,
        [item.id]: feedbackType
      }));
    } catch (err) {
      setError(err.message);
    }
  };

  const loadSaved = async () => {
    if (!session) return;
    try {
      const res = await api.getSavedRecommendations(session.id, guestToken, isCustomer);
      setSavedItems(res?.results || []);
      setShowSaved(true);
    } catch (err) {
      setError(err.message);
    }
  };

  const loadPrefs = async () => {
    if (!session) return;
    try {
      const res = await api.getRecommendationPreferences(session.id, guestToken, isCustomer);
      const exp = res?.explicit || {};
      setPrefs({
        interests: exp.interests || [],
        styles: exp.styles || [],
        price_min: exp.price_min ?? "",
        price_max: exp.price_max ?? ""
      });
      setShowPrefs(true);
    } catch (err) {
      setError(err.message);
    }
  };

  const savePrefs = async (e) => {
    e.preventDefault();
    if (!session) return;
    try {
      await api.updateRecommendationPreferences(
        session.id,
        {
          interests: prefs.interests,
          styles: prefs.styles,
          price_min: prefs.price_min ? Number(prefs.price_min) : null,
          price_max: prefs.price_max ? Number(prefs.price_max) : null
        },
        guestToken,
        isCustomer
      );
      setShowPrefs(false);
      await sendTurn({ action: "recommend" });
    } catch (err) {
      setError(err.message);
    }
  };

  const pendingQ = session?.pending_question;
  const recommendedProducts = turnData?.products || [];

  return (
    <section
      id="gift-curator"
      className={fullPage ? "page-section conversation" : "gift-curator"}
    >
      <div className="container">
        {!floating && <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "16px" }}>
          <div>
            <h2 className="section-title">
              Not Just A Gift.
              <br />
              The Perfect One.
            </h2>
            <p className="curator-desc">
              Tell us who you’re shopping for, the occasion and your budget.
            </p>
          </div>

          {isOnline && session && (
            <div style={{ display: "flex", gap: "10px", marginBottom: "30px", flexWrap: "wrap" }}>
              <button type="button" className="btn-secondary" style={{ padding: "10px 16px" }} onClick={loadSaved}>
                Saved Picks
              </button>
              <button type="button" className="btn-secondary" style={{ padding: "10px 16px" }} onClick={loadPrefs}>
                Preferences
              </button>
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: "10px 16px" }}
                onClick={() => {
                  localStorage.removeItem(GUEST_REC_KEY);
                  setMessages([]); setTurnData(null);
                  initLiveSession("gift");
                }}
              >
                Start over
              </button>
            </div>
          )}
        </div>}

        {!isOnline ? (
          <p role="status">Gift suggestions are temporarily unavailable. Please check back shortly.</p>
        ) : (
          <div className="curator-box">
            <div className="thread" aria-live="polite">
              {floating && !messages.length && (isCustomer || !pendingQ) && (
                <p>Who are you shopping for?</p>
              )}
              {messages.map((m,i)=><p ref={i===messages.length-1?latestReply:null} className={m.mine?"mine":""} key={i}>{m.text}</p>)}
            </div>
            {error && (
              <div className="inline-alert error" style={{ width: "100%" }}>
                {error}
              </div>
            )}

            {floating && isCustomer ? null : pendingQ ? (
              <div className="wizard">
                {session?.questionnaire?.total_steps && (
                  <div className="wizard-progress">
                    <div
                      className="wizard-bar"
                      style={{
                        width: `${Math.min(
                          100,
                          ((session.questionnaire.step || 1) / session.questionnaire.total_steps) *
                            100
                        )}%`
                      }}
                    />
                  </div>
                )}

                <div className="wizard-step">
                  <h3>{pendingQ.prompt}</h3>

                  {Array.isArray(pendingQ.options) && pendingQ.options.length > 0 ? (
                    <div className="wizard-options">
                      {pendingQ.options.map((opt) => {
                        const val = typeof opt === "object" ? opt.value : opt;
                        const label = typeof opt === "object" ? opt.label : opt;
                        const isMulti = pendingQ.input_type === "multiple_choice";
                        const selected = multiChoice.includes(val);
                        return (
                          <button
                            type="button"
                            key={String(val)}
                            className="wizard-option"
                            style={
                              selected
                                ? { background: "var(--burgundy)", color: "#fff" }
                                : undefined
                            }
                            disabled={loading}
                            onClick={() => {
                              if (isMulti) {
                                setMultiChoice((prev) =>
                                  prev.includes(val)
                                    ? prev.filter((x) => x !== val)
                                    : [...prev, val]
                                );
                              } else {
                                sendTurn({
                                  action: "answer",
                                  question_id: pendingQ.key,
                                  field: pendingQ.target_field,
                                  value: val
                                });
                              }
                            }}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <form
                      className="curator-chat-row"
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!answerInput.trim()) return;
                        sendTurn({
                          action: "answer",
                          question_id: pendingQ.key,
                          field: pendingQ.target_field,
                          value: answerInput.trim()
                        });
                      }}
                    >
                      <input
                        className="mb-input"
                        type={pendingQ.input_type === "number" || pendingQ.input_type === "currency" ? "number" : "text"}
                        placeholder="Type your answer..."
                        value={answerInput}
                        onChange={(e) => setAnswerInput(e.target.value)}
                      />
                      <button type="submit" className="btn-primary" disabled={loading}>
                        Submit
                      </button>
                    </form>
                  )}

                  <div style={{ display: "flex", gap: "12px", marginTop: "20px", flexWrap: "wrap" }}>
                    {pendingQ.input_type === "multiple_choice" && multiChoice.length > 0 && (
                      <button
                        type="button"
                        className="btn-primary"
                        onClick={() =>
                          sendTurn({
                            action: "answer",
                            question_id: pendingQ.key,
                            field: pendingQ.target_field,
                            value: multiChoice
                          })
                        }
                      >
                        Continue ({multiChoice.length})
                      </button>
                    )}
                    {pendingQ.allow_skip !== false && (
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ padding: "10px 18px" }}
                        onClick={() =>
                          sendTurn({
                            action: "skip",
                            question_id: pendingQ.key,
                            field: pendingQ.target_field
                          })
                        }
                      >
                        Skip
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{ padding: "10px 18px" }}
                      onClick={() => sendTurn({ action: "back" })}
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      className="btn-primary"
                      style={{ padding: "10px 18px" }}
                      onClick={() => sendTurn({ action: "recommend" })}
                    >
                      Recommend Now
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ width: "100%" }}>
                <p style={{ color: "var(--grey)" }}>
                  {!floating && !messages.length && "Ask our AI Curator or launch the guided questionnaire."}
                </p>
                <div style={{ display: "flex", gap: "10px", marginTop: "14px", flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => sendTurn({ action: "recommend" })}
                    disabled={loading}
                  >
                    Refresh Recommendations
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => sendTurn({ action: "start", shopping_intent: "gift" })}
                    disabled={loading}
                  >
                    Restart Guided Questions
                  </button>
                </div>
              </div>
            )}

            {floating && !isCustomer ? (
              <button className="chat-signin" onClick={() => navigate("/login")}>Sign in to type a message</button>
            ) : (
            <form
              className="curator-chat-row composer"
              onSubmit={(e) => {
                e.preventDefault();
                if (!chatInput.trim() || !session || loading) return;
                sendTurn({ action: "message", message: chatInput.trim() });
                setChatInput("");
              }}
            >
              <input
                className="mb-input"
                type="text"
                aria-label="Message"
                disabled={!isCustomer || loading || !session}
                placeholder={floating ? "Type a message..." :
                  isCustomer
                    ? "Describe who you are shopping for (e.g. Anniversary gift for wife under ₹3000)..."
                    : "Sign in for chat"
                }
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
              />
              {isCustomer ? (
                <button type="submit" className="btn-primary" disabled={loading}>
                  {floating ? "Send" : "Ask AI"}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => navigate("/login")}
                >
                  Sign In
                </button>
              )}
            </form>)}

            {recommendedProducts.length > 0 && (
              <div className="recommendations" style={{ marginTop: "32px" }}>
                <div className="recommendation-header">
                  <h3>Curated For You ({turnData?.total_found || recommendedProducts.length})</h3>
                </div>
                <div className="recommendation-grid">
                  {recommendedProducts.map((raw, idx) => {
                    const item = normalizeProduct(raw);
                    const fbState = feedbackMap[item.id];
                    return (
                      <div className="recommendation-card" key={item.id}>
                        <img loading="lazy" decoding="async"
                          src={item.image}
                          alt={item.title}
                          style={{ height: "200px", objectFit: "cover", marginBottom: "12px", cursor: "pointer" }}
                          onClick={() => {
                            api
                              .trackRecommendationEvent(
                                {
                                  event_id: makeUuid(),
                                  event_type: "product_clicked",
                                  session_id: session.id,
                                  product_id: item.id,
                                  result_token: raw.feedback?.result_token,
                                  position: idx + 1
                                },
                                guestToken,
                                isCustomer
                              )
                              .catch(() => {});
                            navigate(`/products/${item.slug}`);
                          }}
                        />
                        <h4>{item.title}</h4>
                        <p>{formatPrice(item.price)}</p>

                        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginTop: "12px" }}>
                          <button
                            type="button"
                            className="btn-primary"
                            style={{ padding: "8px 12px", fontSize: "12px" }}
                            onClick={() => {
                              addToCart(item);
                              api
                                .trackRecommendationEvent(
                                  {
                                    event_id: makeUuid(),
                                    event_type: "product_added_to_cart",
                                    session_id: session.id,
                                    product_id: item.id,
                                    result_token: raw.feedback?.result_token,
                                    quantity: 1
                                  },
                                  guestToken,
                                  isCustomer
                                )
                                .catch(() => {});
                            }}
                          >
                            Add To Bag
                          </button>
                          <button
                            type="button"
                            className="btn-secondary"
                            style={{ padding: "8px 10px", fontSize: "12px", display: "inline-flex", alignItems: "center", gap: "4px" }}
                            onClick={() => handleFeedback(raw, "like")}
                          >
                            {fbState === "like" ? (
                              <>
                                <span>Liked</span>
                                <CheckIcon size={12} />
                              </>
                            ) : (
                              <ThumbsUpIcon size={13} />
                            )}
                          </button>
                          <button
                            type="button"
                            className="btn-secondary"
                            style={{ padding: "8px 10px", fontSize: "12px", display: "inline-flex", alignItems: "center" }}
                            onClick={() => handleFeedback(raw, "dislike")}
                          >
                            <ThumbsDownIcon size={13} />
                          </button>
                          <button
                            type="button"
                            className="btn-secondary"
                            style={{ padding: "8px 10px", fontSize: "12px", display: "inline-flex", alignItems: "center", gap: "4px" }}
                            onClick={() => handleFeedback(raw, "save")}
                          >
                            <HeartIcon filled={fbState === "save"} size={13} />
                            <span>{fbState === "save" ? "Saved" : "Save"}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {showSaved && (
          <div className="backend-modal-backdrop" onClick={(e) => e.target === e.currentTarget && setShowSaved(false)}>
            <div className="backend-modal-card">
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "16px" }}>
                <h3>Saved Recommendations</h3>
                <button type="button" onClick={() => setShowSaved(false)} style={{ background: "none", fontSize: "24px" }}>
                  ×
                </button>
              </div>
              {savedItems.length === 0 ? (
                <p style={{ color: "var(--grey)" }}>No saved AI recommendations yet.</p>
              ) : (
                <div className="form-grid">
                  {savedItems.map((s) => {
                    const p = normalizeProduct(s.product || s);
                    return (
                      <div className="panel-card" key={p.id}>
                        <strong>{p.title}</strong>
                        <div>{formatPrice(p.price)}</div>
                      </div>
                    );
                  })}
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={async () => {
                      await api.clearSavedRecommendations(session.id, guestToken, isCustomer);
                      setSavedItems([]);
                    }}
                  >
                    Clear All Saved
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {showPrefs && (
          <div className="backend-modal-backdrop" onClick={(e) => e.target === e.currentTarget && setShowPrefs(false)}>
            <form className="backend-modal-card form-grid" onSubmit={savePrefs}>
              <h3>Curator Preferences</h3>
              <input
                className="mb-input"
                type="text"
                placeholder="Interests (comma separated)"
                value={prefs.interests.join(", ")}
                onChange={(e) =>
                  setPrefs({
                    ...prefs,
                    interests: e.target.value.split(",").map((s) => s.trim()).filter(Boolean)
                  })
                }
              />
              <div className="form-grid-2">
                <input
                  className="mb-input"
                  type="number"
                  placeholder="Min Price"
                  value={prefs.price_min}
                  onChange={(e) => setPrefs({ ...prefs, price_min: e.target.value })}
                />
                <input
                  className="mb-input"
                  type="number"
                  placeholder="Max Price"
                  value={prefs.price_max}
                  onChange={(e) => setPrefs({ ...prefs, price_max: e.target.value })}
                />
              </div>
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                <button type="submit" className="btn-primary">
                  Save &amp; Refresh
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={async () => {
                    await api.resetInferredPreferences(session.id, guestToken, isCustomer);
                    setShowPrefs(false);
                  }}
                >
                  Reset Inferred Signals
                </button>
                <button type="button" className="btn-secondary" onClick={() => setShowPrefs(false)}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </section>
  );
}

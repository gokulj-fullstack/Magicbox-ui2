import { useEffect, useState } from "react";
import { api } from "../api/endpoints";
import { useAuth } from "../context/AuthContext";
import { useStore } from "../context/StoreContext";

export function AuthPage({ initialMode = "login" }) {
  const { login, register, loginWithGoogle, customerUser } = useAuth();
  const { navigate } = useStore();

  const [mode, setMode] = useState(initialMode);
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [verifyToken, setVerifyToken] = useState("");
  const [status, setStatus] = useState({ type: "", text: "" });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: "", text: "" });
    setSubmitting(true);
    try {
      if (mode === "login") {
        await login(form.email.trim(), form.password);
        navigate("/account");
      } else {
        const res = await register({
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          password: form.password
        });
        if (res.verification_token) {
          setVerifyToken(res.verification_token);
          setStatus({
            type: "success",
            text: "Account created! Click Verify Email below to mark your email verified."
          });
        } else {
          setStatus({ type: "success", text: res.message || "Registration processed." });
        }
      }
    } catch (err) {
      setStatus({ type: "error", text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyEmail = async () => {
    try {
      const res = await api.verifyEmail({
        email: form.email.trim() || customerUser?.email,
        token: verifyToken
      });
      setVerifyToken("");
      setStatus({ type: "success", text: res.message || "Email verified." });
    } catch (err) {
      setStatus({ type: "error", text: err.message });
    }
  };

  const googleClientId = import.meta.env?.VITE_GOOGLE_CLIENT_ID;
  const handleGoogleSignIn = () => {
    if (!googleClientId || !window.google?.accounts?.id) {
      setStatus({
        type: "error",
        text: "Google sign-in is unavailable. Please sign in with your email."
      });
      return;
    }
    window.google.accounts.id.initialize({
      client_id: googleClientId,
      callback: async (response) => {
        try {
          await loginWithGoogle(response.credential);
          navigate("/account");
        } catch (err) {
          setStatus({ type: "error", text: err.message });
        }
      }
    });
    window.google.accounts.id.prompt();
  };

  return (
    <section className="page-section">
      <div className="container" style={{ maxWidth: "560px" }}>
        <div className="page-header">
          <div>
            <h1>{mode === "login" ? "Welcome Back" : "Create Account"}</h1>
            <p className="page-subtitle">
              {mode === "login"
                ? "Sign in to view your orders and saved gifts."
                : "Join MAGIX BOX for loyalty rewards, saved addresses, and AI Curator."}
            </p>
          </div>
        </div>

        <div className="tab-bar">
          <button
            type="button"
            className={`tab-btn${mode === "login" ? " active" : ""}`}
            onClick={() => setMode("login")}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`tab-btn${mode === "register" ? " active" : ""}`}
            onClick={() => setMode("register")}
          >
            Create Account
          </button>
        </div>

        <form className="cream-panel form-grid" onSubmit={handleSubmit}>
          {mode === "register" && (
            <>
              <input autoComplete="name"
                className="mb-input"
                type="text"
                placeholder="Full Name"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
              <input autoComplete="tel" type="tel"
                className="mb-input"
                
                placeholder="Phone Number (optional)"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </>
          )}

          <input autoComplete="email"
            className="mb-input"
            type="email"
            placeholder="Email address"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />

          <input
            className="mb-input"
            type="password"
            minLength={mode === "register" ? 8 : undefined}
            placeholder={mode === "register" ? "Password (min 8 characters)" : "Password"}
            required
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />

          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting
              ? "Please wait..."
              : mode === "login"
                ? "Sign In"
                : "Create Account"}
          </button>

          {mode === "login" && (
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
              {googleClientId && window.google?.accounts?.id && (
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: "10px 16px", fontSize: "13px" }}
                onClick={handleGoogleSignIn}
              >
                Continue with Google
              </button>
              )}
              <a
                href="/forgot-password"
                style={{ fontSize: "14px", color: "var(--burgundy)", textDecoration: "underline" }}
                onClick={(e) => {
                  e.preventDefault();
                  navigate("/forgot-password");
                }}
              >
                Forgot Password?
              </a>
            </div>
          )}

          {status.text && (
            <div className={`inline-alert ${status.type}`}>{status.text}</div>
          )}

          {verifyToken && (
            <button type="button" className="btn-secondary" onClick={handleVerifyEmail}>
              Verify Email Now
            </button>
          )}

          {customerUser && (
            <div className="inline-alert">
                <button
                  type="button"
                  style={{ background: "none", textDecoration: "underline", color: "var(--burgundy)", marginRight: "10px" }}
                  onClick={() => navigate("/account")}
                >
                  My account ({customerUser.email})
                </button>
            </div>
          )}
        </form>
      </div>
    </section>
  );
}

export function PasswordResetPage({ mode = "forgot" }) {
  const { route, navigate } = useStore();
  const params = new URLSearchParams(route.split("?")[1] || "");

  const [email, setEmail] = useState(params.get("email") || "");
  const [token, setToken] = useState(params.get("token") || "");
  const [newPassword, setNewPassword] = useState("");
  const [status, setStatus] = useState({ type: "", text: "" });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: "", text: "" });
    try {
      if (mode === "forgot") {
        const res = await api.forgotPassword(email.trim());
        setStatus({ type: "success", text: res.message || "Reset link sent if account exists." });
      } else {
        const res = await api.resetPassword({
          email: email.trim(),
          token: token.trim(),
          new_password: newPassword
        });
        setStatus({ type: "success", text: res.message || "Password reset complete." });
      }
    } catch (err) {
      setStatus({ type: "error", text: err.message });
    }
  };

  return (
    <section className="page-section">
      <div className="container" style={{ maxWidth: "520px" }}>
        <div className="page-header">
          <div>
            <h1>{mode === "forgot" ? "Forgot Password" : "Reset Password"}</h1>
            <p className="page-subtitle">
              {mode === "forgot"
                ? "Enter your email to receive a password reset link."
                : "Set a new password (minimum 8 characters)."}
            </p>
          </div>
        </div>

        <form className="cream-panel form-grid" onSubmit={handleSubmit}>
          <input
            className="mb-input"
            type="email"
            placeholder="Email Address"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          {mode === "reset" && (
            <>
              <input
                className="mb-input"
                type="text"
                placeholder="Reset Token"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
              />
              <input
                className="mb-input"
                type="password"
                minLength={8}
                placeholder="New Password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </>
          )}
          <button type="submit" className="btn-primary">
            {mode === "forgot" ? "Send Reset Link" : "Reset Password"}
          </button>

          {status.text && <div className={`inline-alert ${status.type}`}>{status.text}</div>}

          <button
            type="button"
            className="btn-secondary"
            onClick={() => navigate("/login")}
          >
            Back to Sign In
          </button>
        </form>
      </div>
    </section>
  );
}

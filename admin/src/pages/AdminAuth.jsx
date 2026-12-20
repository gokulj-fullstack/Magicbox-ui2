import { useState } from "react";
import { adminApi } from "../api/endpoints";
import { useAuth } from "../context/AuthContext";
import { useRealtime } from "../context/RealtimeContext";

export default function AdminAuth() {
  const { login } = useAuth();
  const { backendStatus } = useRealtime();

  const [mode, setMode] = useState("login"); // 'login' | 'forgot' | 'reset'
  const [form, setForm] = useState({ email: "", password: "", token: "", newPassword: "" });
  const [status, setStatus] = useState({ type: "", text: "" });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: "", text: "" });
    setSubmitting(true);
    try {
      if (mode === "login") {
        await login(form.email.trim(), form.password);
      } else if (mode === "forgot") {
        const res = await adminApi.forgotPassword(form.email.trim());
        setStatus({ type: "success", text: res.message || "Reset email sent if account exists." });
      } else {
        const res = await adminApi.resetPassword({
          email: form.email.trim(),
          token: form.token.trim(),
          new_password: form.newPassword
        });
        setStatus({ type: "success", text: res.message || "Password updated. Please sign in." });
        setMode("login");
      }
    } catch (err) {
      setStatus({ type: "error", text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-section">
      <div className="container" style={{ maxWidth: "540px" }}>
        <div className="page-header">
          <div>
            <h1>
              {mode === "login"
                ? "Admin Studio Sign In"
                : mode === "forgot"
                  ? "Forgot Password"
                  : "Reset Admin Password"}
            </h1>
            <p className="page-subtitle">
              Use your staff account to manage the store.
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
            className={`tab-btn${mode === "forgot" ? " active" : ""}`}
            onClick={() => setMode("forgot")}
          >
            Forgot Password
          </button>
          <button
            type="button"
            className={`tab-btn${mode === "reset" ? " active" : ""}`}
            onClick={() => setMode("reset")}
          >
            Reset Password
          </button>
        </div>

        <form className="cream-panel form-grid" onSubmit={handleSubmit}>
          <input
            className="mb-input"
            type="text"
            placeholder="Admin Email or Username"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />

          {mode === "login" && (
            <input
              className="mb-input"
              type="password"
              placeholder="Password"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          )}

          {mode === "reset" && (
            <>
              <input
                className="mb-input"
                type="text"
                placeholder="Reset Token"
                required
                value={form.token}
                onChange={(e) => setForm({ ...form, token: e.target.value })}
              />
              <input
                className="mb-input"
                type="password"
                minLength={8}
                placeholder="New Password (min 8 chars)"
                required
                value={form.newPassword}
                onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
              />
            </>
          )}

          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting
              ? "Working..."
              : mode === "login"
                ? "Sign In"
                : mode === "forgot"
                  ? "Send Reset Email"
                  : "Reset Password"}
          </button>

          {status.text && (
            <div className={`inline-alert ${status.type}`}>{status.text}</div>
          )}

          {backendStatus === "offline" && <p role="status">Sign-in is temporarily unavailable. Please try again shortly.</p>}
        </form>
      </div>
    </section>
  );
}

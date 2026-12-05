import { useState } from "react";
import { api, setToken } from "./api";

export default function AuthForm({ onAuth, onCancel }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const login = mode === "login";

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const data = await api(`/auth/${login ? "login" : "register"}`, {
        method: "POST",
        body: { email, password },
      });
      setToken(data.access_token);
      onAuth(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="auth" onSubmit={submit}>
      <h2>{login ? "Welcome back" : "Create account"}</h2>

      <label>
        <span>Email</span>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
               placeholder="you@example.com" autoComplete="email" required />
      </label>

      <label>
        <span>Password</span>
        <span className="pw">
          <input type={show ? "text" : "password"} value={password}
                 onChange={(e) => setPassword(e.target.value)}
                 placeholder={login ? "Your password" : "At least 8 characters"}
                 autoComplete={login ? "current-password" : "new-password"}
                 minLength={login ? undefined : 8} maxLength={64} required />
          <button type="button" className="pw-toggle" onClick={() => setShow(!show)}>
            {show ? "Hide" : "Show"}
          </button>
        </span>
      </label>

      {error && <p className="error" role="alert">{error}</p>}

      <button className="primary big" disabled={busy}>
        {busy ? "Please wait…" : login ? "Log in" : "Sign up"}
      </button>

      <p className="switch">
        {login ? "New here?" : "Already have an account?"}{" "}
        <button type="button" className="link"
                onClick={() => { setMode(login ? "register" : "login"); setError(""); }}>
          {login ? "Create an account" : "Log in"}
        </button>
      </p>

      {onCancel && (
        <button type="button" className="link" onClick={onCancel}>Continue without account</button>
      )}
    </form>
  );
}
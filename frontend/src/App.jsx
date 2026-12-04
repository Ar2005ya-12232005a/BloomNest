import { useEffect, useState } from "react";
import { api, getToken, setToken } from "./api";
import AuthForm from "./AuthForm";
import AssessForm from "./AssessForm";
import History from "./History";
import './style.css';

export default function App() {
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState("check");
  const [showAuth, setShowAuth] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    if (getToken()) api("/auth/me").then(setUser).catch(() => {});
    const expired = () => setUser(null);
    window.addEventListener("auth-expired", expired);
    return () => window.removeEventListener("auth-expired", expired);
  }, []);

  function logout() {
    setToken(null);
    setUser(null);
    setTab("check");
  }

  return (
    <main>
      <header>
        <h1>Bloom Nest</h1>
        {user ? (
          <div className="bar">
            <span>{user.email}</span>
            <button className="link" onClick={logout}>Log out</button>
          </div>
        ) : (
          <button className="link" onClick={() => setShowAuth(true)}>Log in / Sign up</button>
        )}
      </header>

      <p className="disclaimer">
        This tool is not a diagnosis and does not replace medical advice. If you feel
        very unwell, seek medical care straight away.
      </p>

      {showAuth && !user ? (
        <AuthForm
          onAuth={(u) => { setUser(u); setShowAuth(false); }}
          onCancel={() => setShowAuth(false)}
        />
      ) : (
        <>
          {user && (
            <nav>
              <button className={tab === "check" ? "tab on" : "tab"} onClick={() => setTab("check")}>Check</button>
              <button className={tab === "history" ? "tab on" : "tab"} onClick={() => setTab("history")}>History</button>
            </nav>
          )}
          {tab === "check" ? (
            <>
              <AssessForm onDone={() => setRefresh((n) => n + 1)} />
              {!user && <p className="hint">Log in to save your results and see your history.</p>}
            </>
          ) : (
            <History refresh={refresh} />
          )}
        </>
      )}
    </main>
  );
}
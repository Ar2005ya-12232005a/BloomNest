import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { api, getToken, setToken } from "./api";
import { BOT_NAME } from "./botConfig";
import Logo from "./Logo";
import Landing from "./Landing";
import Dashboard from "./Dashboard";
import AssessForm from "./AssessForm";
import ChatBot from "./ChatBot";
import Reports from "./Reports";
import Insights from "./Insights";

const ico = (d) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
       strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
);

const NAV = [
  // Nest (house) with a heart
  ["dashboard", "Dashboard", ico(<>
    <path d="M3.5 11.2 12 4l8.5 7.2V19a1.5 1.5 0 0 1-1.5 1.5h-14A1.5 1.5 0 0 1 3.5 19z"
          fill="currentColor" fillOpacity=".15" />
    <path d="M12 17.2c-2.2-1.4-3.2-2.5-3.2-3.8a1.8 1.8 0 0 1 3.2-1.1 1.8 1.8 0 0 1 3.2 1.1c0 1.3-1 2.4-3.2 3.8z"
          fill="currentColor" stroke="none" />
  </>)],

  // Clipboard with a heartbeat line
  ["check", "New check", ico(<>
    <rect x="5" y="4.5" width="14" height="16.5" rx="2.5" fill="currentColor" fillOpacity=".15" />
    <rect x="9" y="2.5" width="6" height="4" rx="1.3" fill="var(--card)" />
    <path d="M8 14h2l1.2-2.8 1.8 5.2 1.2-2.4H16" />
  </>)],

  // Bar chart with a sparkle
  ["insights", "Insights", ico(<>
    <path d="M4 20.5h16M7 17v-5M12 17V8M17 17v-3" />
    <path d="M18 3l.9 2.1L21 6l-2.1.9L18 9l-.9-2.1L15 6l2.1-.9z" fill="currentColor" stroke="none" />
  </>)],

  // Document with lines
  ["reports", "Reports", ico(<>
    <path d="M6 3h8l4 4v13a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 5 20V4.5A1.5 1.5 0 0 1 6 3z"
          fill="currentColor" fillOpacity=".15" />
    <path d="M14 3v4h4M8.5 12h7M8.5 15.5h7M8.5 8.5h2.5" />
  </>)],

  // Robot head with a bow
  ["chat", BOT_NAME, ico(<>
    <rect x="4" y="8" width="16" height="12" rx="5" fill="currentColor" fillOpacity=".15" />
    <path d="M12 8c-2.5-3-5-1.5-4 .5 1 1.2 3 .8 4-.5zM12 8c2.5-3 5-1.5 4 .5-1 1.2-3 .8-4-.5z"
          fill="currentColor" stroke="none" />
    <circle cx="9" cy="13.5" r="1.3" fill="currentColor" stroke="none" />
    <circle cx="15" cy="13.5" r="1.3" fill="currentColor" stroke="none" />
    <path d="M9.5 16.5q2.5 1.6 5 0" />
  </>)],
];

function displayName(email) {
  const local = email.split("@")[0];
  const base = local.replace(/[0-9]+/g, " ").replace(/[._-]+/g, " ").trim() || local;
  return base.split(/\s+/).map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");
}

const Person = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <circle cx="12" cy="8" r="4.2" />
    <path d="M3.8 21c.7-4.4 4-6.6 8.2-6.6s7.5 2.2 8.2 6.6z" />
  </svg>
);

export default function App() {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!getToken());
  const [view, setView] = useState("dashboard");
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    if (getToken()) api("/auth/me").then(setUser).catch(() => {}).finally(() => setReady(true));
    const expired = () => setUser(null);
    window.addEventListener("auth-expired", expired);
    return () => window.removeEventListener("auth-expired", expired);
  }, []);

  function logout() {
    setToken(null);
    setUser(null);
    setView("dashboard");
  }

  if (!ready) return <p style={{ padding: 24 }}>Loading…</p>;

  if (!user)
    return (
      <Routes>
        <Route path="/" element={<Landing onAuth={setUser} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    );

  return (
    <div className="app">
      <aside className="side">
        <div className="brand"><Logo size={32} /></div>

        <nav className="menu">
          {NAV.map(([id, label, icon]) => (
            <button key={id} className={view === id ? "navbtn on" : "navbtn"} onClick={() => setView(id)}>
              <span className="nico">{icon}</span>
              <span className="nlabel">{label}</span>
            </button>
          ))}
        </nav>

        <div className="spacer" />

        <div className="profile">
          <span className="avatar"><Person /></span>
          <div className="pinfo">
            <strong>{displayName(user.email)}</strong>
            <button className="logout" onClick={logout}>Log out</button>
          </div>
        </div>
      </aside>

      <div className="content">
        <p className="disclaimer">Not a diagnosis. If you feel very unwell, seek medical care straight away.</p>
        {view === "dashboard" && <Dashboard user={user} refresh={refresh} go={setView} />}
        {view === "check" && (
          <>
            <h1 className="page">New check</h1>
            <AssessForm onDone={() => setRefresh((n) => n + 1)} />
          </>
        )}
        {view === "insights" && <Insights go={setView} />}
        {view === "reports" && <Reports go={setView} />}
        <div hidden={view !== "chat"}>
          <ChatBot />
        </div>
      </div>
    </div>
  );
}
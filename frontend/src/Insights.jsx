import { useEffect, useState } from "react";
import { api } from "./api";

const GREEN = "#7ddc9a", AMBER = "#ffd27a", RED = "#ff6b6b", GREY = "#8d8086", PINK = "#f05080";

const LEVELS = {
  not_flagged: { color: GREEN, icon: "✓", title: "No risk flag", text: "Your latest readings raised no flag. If you feel unwell, contact your doctor." },
  contact_doctor: { color: AMBER, icon: "!", title: "Talk to your doctor", text: "Please contact your doctor today." },
  urgent: { color: RED, icon: "!!", title: "Urgent", text: "Seek medical care now." },
  no_prediction: { color: GREY, icon: "?", title: "Could not assess", text: "Check your readings, and contact your doctor if they are correct." },
};

const toC = (f) => ((f - 32) * 5) / 9;

// zones: [upper limit, colour, label]
const GAUGES = [
  { name: "Top BP", unit: "mmHg", get: (i) => i.SystolicBP, min: 70, max: 200, digits: 0,
    zones: [[140, GREEN, "Below warning level"], [160, AMBER, "High"], [200, RED, "Severe"]] },
  { name: "Bottom BP", unit: "mmHg", get: (i) => i.DiastolicBP, min: 40, max: 140, digits: 0,
    zones: [[90, GREEN, "Below warning level"], [110, AMBER, "High"], [140, RED, "Severe"]] },
  { name: "Temperature", unit: "°C", get: (i) => toC(i.BodyTemp), min: 35, max: 41, digits: 1,
    zones: [[38, GREEN, "No fever"], [41, AMBER, "Fever"]] },
  { name: "Heart rate", unit: "bpm", get: (i) => i.HeartRate, min: 40, max: 140, digits: 0,
    zones: [[60, AMBER, "Below typical"], [100.5, GREEN, "Typical"], [140, AMBER, "Above typical"]] },
];

// ignore impossible saved values so they don't distort the picture
const plausible = (g, x) =>
  Number.isFinite(x) && (g.unit === "°C" ? x >= 30 && x <= 45 : x >= 20 && x <= 300);

function zoneOf(g, x) {
  // limits are "from this value upwards", except the typical heart rate which includes 100
  return g.zones.find(([hi]) => x < hi - 0.001) || g.zones[g.zones.length - 1];
}

function point(frac, r) {
  const a = Math.PI * (1 - frac);
  return [100 + r * Math.cos(a), 100 - r * Math.sin(a)];
}

function arc(from, to) {
  const [x1, y1] = point(from, 78), [x2, y2] = point(to, 78);
  return `M ${x1} ${y1} A 78 78 0 0 1 ${x2} ${y2}`;
}

const card = {
  background: "linear-gradient(160deg, rgba(240,80,128,.10), rgba(255,255,255,.02))",
  border: "1px solid rgba(240,80,128,.22)", borderRadius: 18, padding: 20,
};
const grid = (min) => ({ display: "grid", gap: 16, gridTemplateColumns: `repeat(auto-fit, minmax(${min}px, 1fr))`, marginBottom: 16 });

function Gauge({ g, rows }) {
  const values = rows.map((r) => g.get(r.inputs)).filter((x) => plausible(g, x));
  const latest = g.get(rows[0].inputs);
  if (!plausible(g, latest)) return <div style={card}><h3>{g.name}</h3><p>Latest value looks invalid.</p></div>;

  const frac = (x) => Math.min(1, Math.max(0, (x - g.min) / (g.max - g.min)));
  const [, color, label] = zoneOf(g, latest);
  const earlier = values.slice(1);
  const avg = earlier.length ? earlier.reduce((a, b) => a + b, 0) / earlier.length : null;
  const diff = avg === null ? null : latest - avg;
  const [nx, ny] = point(frac(latest), 60);
  let start = 0;

  return (
    <div style={{ ...card, textAlign: "center" }}>
      <h3 style={{ margin: "0 0 8px" }}>{g.name}</h3>
      <svg viewBox="0 0 200 112" style={{ width: "100%", maxWidth: 240 }} role="img"
           aria-label={`${g.name} ${latest.toFixed(g.digits)} ${g.unit}, ${label}`}>
        {g.zones.map(([hi, c], i) => {
          const end = frac(hi);
          const d = arc(start, end);
          start = end;
          return <path key={i} d={d} stroke={c} strokeWidth="16" fill="none" opacity=".85" />;
        })}
        <line x1="100" y1="100" x2={nx} y2={ny} stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
        <circle cx="100" cy="100" r="7" fill="currentColor" />
      </svg>
      <div style={{ fontSize: 30, fontWeight: 700 }}>
        {latest.toFixed(g.digits)} <small style={{ fontSize: 14, opacity: .7 }}>{g.unit}</small>
      </div>
      <div style={{ color, fontWeight: 600 }}>{label}</div>
      <div style={{ opacity: .7, fontSize: 13, marginTop: 6 }}>
        {diff === null ? "First reading"
          : Math.abs(diff) < (g.digits ? 0.2 : 2) ? "→ About your usual"
          : `${diff > 0 ? "▲" : "▼"} ${Math.abs(diff).toFixed(g.digits)} vs your average`}
      </div>
    </div>
  );
}

function Ring({ rows }) {
  let offset = 0;
  return (
    <div style={card}>
      <h3 style={{ marginTop: 0 }}>Your results so far</h3>
      <div style={{ display: "flex", gap: 20, alignItems: "center", flexWrap: "wrap" }}>
        <svg viewBox="0 0 42 42" width="150" height="150" aria-hidden="true">
          {Object.entries(LEVELS).map(([key, l]) => {
            const pct = (rows.filter((r) => r.level === key).length / rows.length) * 100;
            const el = <circle key={key} cx="21" cy="21" r="15.9155" fill="none" stroke={l.color}
              strokeWidth="6" strokeDasharray={`${pct} ${100 - pct}`} strokeDashoffset={25 - offset} />;
            offset += pct;
            return pct ? el : null;
          })}
          <text x="21" y="22" textAnchor="middle" fontSize="9" fontWeight="700" fill="currentColor">{rows.length}</text>
          <text x="21" y="28" textAnchor="middle" fontSize="3.5" fill="currentColor">checks</text>
        </svg>
        <div>
          {Object.entries(LEVELS).map(([key, l]) => (
            <p key={key} style={{ margin: "8px 0" }}>
              <span style={{ color: l.color }}>●</span> {l.title}: <b>{rows.filter((r) => r.level === key).length}</b>
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}

function Journey({ rows }) {
  return (
    <div style={card}>
      <h3 style={{ marginTop: 0 }}>Your check journey</h3>
      <p style={{ opacity: .7, marginTop: 0 }}>Oldest to newest. Each circle is one check.</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
        {rows.slice(0, 14).reverse().map((r) => {
          const l = LEVELS[r.level] || LEVELS.no_prediction;
          const when = new Date(r.created_at);
          return (
            <div key={r.id} style={{ textAlign: "center" }} title={`${when.toLocaleString()}: ${l.title}`}>
              <div style={{ width: 44, height: 44, borderRadius: "50%", background: l.color, color: "#1c0f14",
                            display: "grid", placeItems: "center", fontWeight: 800 }}>{l.icon}</div>
              <small style={{ opacity: .7 }}>{when.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</small>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function Insights({ go }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => { api("/history").then(setRows).catch((e) => setError(e.message)); }, []);

  if (error) return <p className="error" role="alert">{error}</p>;
  if (!rows) return <p>Loading your insights…</p>;
  if (!rows.length)
    return (
      <>
        <h1 className="page">Insights</h1>
        <div style={card}>
          <p>Do your first check to see your health picture.</p>
          <button className="primary" onClick={() => go("check")}>Start a check</button>
        </div>
      </>
    );

  const latest = rows[0];
  const l = LEVELS[latest.level] || LEVELS.no_prediction;
  const sugar = latest.inputs.BS * 18;
  const symptoms = latest.inputs.symptoms || [];

  return (
    <>
      <h1 className="page">Insights</h1>
      <div style={{ ...card, borderColor: l.color, display: "flex", gap: 18, alignItems: "center", marginBottom: 16 }}>
        <div style={{ flex: "0 0 72px", height: 72, borderRadius: "50%", background: l.color, color: "#1c0f14",
                      display: "grid", placeItems: "center", fontSize: 30, fontWeight: 800,
                      boxShadow: `0 0 32px ${l.color}66` }}>{l.icon}</div>
        <div>
          <h2 style={{ margin: 0, color: l.color }}>{l.title}</h2>
          <p style={{ margin: "6px 0 0" }}>{l.text}</p>
          {symptoms.length > 0 && <p style={{ margin: "6px 0 0" }}>You reported: {symptoms.join(", ")}</p>}
          <small style={{ opacity: .7 }}>Latest check: {new Date(latest.created_at).toLocaleString()}</small>
        </div>
      </div>

      <div style={grid(220)}>{GAUGES.map((g) => <Gauge key={g.name} g={g} rows={rows} />)}</div>

      <div style={grid(320)}>
        <Ring rows={rows} />
        <div style={card}>
          <h3 style={{ marginTop: 0 }}>Blood sugar</h3>
          <div style={{ fontSize: 44, fontWeight: 700, color: PINK }}>
            {Number.isFinite(sugar) ? sugar.toFixed(0) : "–"} <small style={{ fontSize: 16 }}>mg/dL</small>
          </div>
          <p style={{ opacity: .75 }}>
            What counts as high depends on when you last ate. Ask your doctor about your target.
          </p>
        </div>
      </div>

      <Journey rows={rows} />
    </>
  );
}
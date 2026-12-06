import { useEffect, useState } from "react";
import { api } from "./api";
import { BOT_NAME } from "./botConfig";
import { LABELS, MESSAGES } from "./constants";

const toC = (f) => ((f - 32) * 5) / 9;

// zones: [upper limit, tone, word shown to the user]
const METRICS = [
  { name: "Top blood pressure", unit: "mmHg", digits: 0, min: 70, max: 200, get: (i) => i.SystolicBP,
    zones: [[140, "ok", "Normal"], [160, "warn", "High"], [200, "bad", "Very high"]] },
  { name: "Bottom blood pressure", unit: "mmHg", digits: 0, min: 40, max: 140, get: (i) => i.DiastolicBP,
    zones: [[90, "ok", "Normal"], [110, "warn", "High"], [140, "bad", "Very high"]] },
  { name: "Heart rate", unit: "bpm", digits: 0, min: 40, max: 140, get: (i) => i.HeartRate,
    zones: [[60, "warn", "Lower than usual range"], [100.5, "ok", "Normal"], [140, "warn", "Higher than usual range"]] },
  { name: "Temperature", unit: "°C", digits: 1, min: 35, max: 41, get: (i) => toC(i.BodyTemp),
    zones: [[38, "ok", "No fever"], [41, "bad", "Fever"]] },
];

const plausible = (m, x) =>
  Number.isFinite(x) && (m.unit === "°C" ? x >= 30 && x <= 45 : x >= 20 && x <= 300);

const zoneOf = (m, x) => m.zones.find(([hi]) => x < hi) || m.zones[m.zones.length - 1];

function Metric({ m, rows }) {
  const latest = m.get(rows[0].inputs);
  if (!plausible(m, latest)) return null;

  const span = m.max - m.min;
  const pos = Math.min(100, Math.max(0, ((latest - m.min) / span) * 100));
  const [, tone, word] = zoneOf(m, latest);

  const earlier = rows.slice(1).map((r) => m.get(r.inputs)).filter((x) => plausible(m, x));
  const avg = earlier.length ? earlier.reduce((a, b) => a + b, 0) / earlier.length : null;

  let prev = m.min;
  return (
    <div className="metric">
      <div className="m-top">
        <span className="m-name">{m.name}</span>
        <span className="m-val">{latest.toFixed(m.digits)} <small>{m.unit}</small></span>
      </div>

      <div className="m-bar" role="img" aria-label={`${m.name}: ${latest.toFixed(m.digits)} ${m.unit}, ${word}`}>
        {m.zones.map(([hi, t], i) => {
          const w = ((Math.min(hi, m.max) - prev) / span) * 100;
          prev = Math.min(hi, m.max);
          return <span key={i} className={`seg ${t}`} style={{ width: `${w}%` }} />;
        })}
        <i className="pin" style={{ left: `${pos}%` }} />
      </div>

      <div className="m-bot">
        <b className={`m-word ${tone}`}>{word}</b>
        <span>{avg === null ? "First reading" : `Your usual: ${avg.toFixed(m.digits)} ${m.unit}`}</span>
      </div>
    </div>
  );
}

export default function Insights({ go }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => { api("/history").then(setRows).catch((e) => setError(e.message)); }, []);

  if (error) return <p className="error" role="alert">{error}</p>;
  if (!rows) return <p>Loading…</p>;

  if (!rows.length)
    return (
      <>
        <h1 className="page">Insights</h1>
        <div className="card">
          <h2>Nothing to show yet</h2>
          <p>Make your first check and your readings will appear here.</p>
          <button className="primary" onClick={() => go("check")}>Make your first check</button>
        </div>
      </>
    );

  const latest = rows[0];
  const symptoms = latest.inputs.symptoms || [];
  const count = (lvl) => rows.filter((r) => r.level === lvl).length;
  const sugarMg = latest.inputs.BS * 18;

  return (
    <>
      <h1 className="page">Insights</h1>

      <section className={`result ${latest.level}`}>
        <h2>Your latest check · {new Date(latest.created_at).toLocaleString()}</h2>
        <p className="msg">{MESSAGES[latest.level]}</p>
        {symptoms.length > 0 && <p>You reported: {symptoms.join(", ").toLowerCase()}</p>}
        <button className="primary" onClick={() => go("chat")}>Ask {BOT_NAME} about this</button>
      </section>

      <div className="card">
        <h2>Your readings</h2>
        <p className="hint">The coloured bar shows where your latest reading sits. The pin is you.</p>
        <div className="metrics">
          {METRICS.map((m) => <Metric key={m.name} m={m} rows={rows} />)}

          <div className="metric">
            <div className="m-top">
              <span className="m-name">Blood sugar</span>
              <span className="m-val">
                {Number.isFinite(sugarMg) ? sugarMg.toFixed(0) : "–"} <small>mg/dL</small>
              </span>
            </div>
            <div className="m-bot">
              <span>{latest.inputs.BS.toFixed(1)} mmol/L. What counts as high depends on when you last ate, so ask your doctor about your target.</span>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <h2>Your history</h2>
        <p>
          You've made <b>{rows.length}</b> {rows.length === 1 ? "check" : "checks"}:{" "}
          {count("not_flagged")} with no flag, {count("contact_doctor")} asking you to contact your doctor
          {count("urgent") > 0 && <>, and <b>{count("urgent")} urgent</b></>}.
        </p>
        <table>
          <thead><tr><th>Date</th><th>BP</th><th>Result</th></tr></thead>
          <tbody>
            {rows.slice(0, 6).map((r) => (
              <tr key={r.id}>
                <td>{new Date(r.created_at).toLocaleString([], { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</td>
                <td>{Math.round(r.inputs.SystolicBP)}/{Math.round(r.inputs.DiastolicBP)}</td>
                <td><span className={`pill ${r.level}`}>{LABELS[r.level]}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
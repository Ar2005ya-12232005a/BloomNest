import { useEffect, useState } from "react";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "./api";
import { LABELS, MESSAGES } from "./constants";

function Chart({ title, data, lines }) {
  return (
    <div className="card">
      <h2>{title}</h2>
      <div style={{ height: 220 }}>
        <ResponsiveContainer>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
            <XAxis dataKey="date" fontSize={12} />
            <YAxis fontSize={12} domain={["auto", "auto"]} />
            <Tooltip />
            <Legend />
            {lines.map(([key, color]) => (
              <Line key={key} dataKey={key} stroke={color} strokeWidth={2} dot={{ r: 3 }} />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

export default function Dashboard({ user, refresh, go }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/history").then(setRows).catch((e) => setError(e.message));
  }, [refresh]);

  if (error) return <p className="error" role="alert">{error}</p>;
  if (!rows) return <p>Loading…</p>;

  if (rows.length === 0) {
    return (
      <>
        <h1 className="page">Welcome</h1>
        <div className="card">
          <h2>No checks yet</h2>
          <p>Enter your first set of readings to start your dashboard.</p>
          <button className="primary" onClick={() => go("check")}>Make your first check</button>
        </div>
      </>
    );
  }

  const latest = rows[0];
  const flagged = rows.filter((r) => r.level === "urgent" || r.level === "contact_doctor").length;
  const series = [...rows].reverse().map((r) => ({
    date: new Date(r.created_at).toLocaleDateString(undefined, { day: "numeric", month: "short" }),
    Systolic: Math.round(r.inputs.SystolicBP),
    Diastolic: Math.round(r.inputs.DiastolicBP),
    "Heart rate": Math.round(r.inputs.HeartRate),
    "Temp °F": Number(r.inputs.BodyTemp.toFixed(1)),
  }));

  return (
    <>
      <h1 className="page">Dashboard</h1>

      <section className={`result ${latest.level}`}>
        <h2>Latest result · {new Date(latest.created_at).toLocaleString()}</h2>
        <p className="msg">{MESSAGES[latest.level]}</p>
        <button className="primary" onClick={() => go("chat")}>Ask the chatbot about this</button>
      </section>

      <div className="stats">
        <div className="card stat"><span>Checks saved</span><strong>{rows.length}</strong></div>
        <div className="card stat"><span>Flagged</span><strong>{flagged}</strong></div>
        <div className="card stat">
          <span>Last BP</span>
          <strong>{Math.round(latest.inputs.SystolicBP)}/{Math.round(latest.inputs.DiastolicBP)}</strong>
        </div>
        <div className="card stat"><span>Last heart rate</span><strong>{Math.round(latest.inputs.HeartRate)}</strong></div>
      </div>

      {series.length > 1 && (
        <div className="charts">
          <Chart title="Blood pressure (mmHg)" data={series} lines={[["Systolic", "#f0507f"], ["Diastolic", "#9c2a52"]]} />
<Chart title="Heart rate and temperature" data={series} lines={[["Heart rate", "#e8798f"], ["Temp °F", "#c9a0a8"]]} />
        </div>
      )}

      <div className="card">
        <h2>Recent checks</h2>
        <table>
          <thead><tr><th>Date</th><th>BP</th><th>HR</th><th>Result</th></tr></thead>
          <tbody>
            {rows.slice(0, 10).map((r) => (
              <tr key={r.id}>
                <td>{new Date(r.created_at).toLocaleString()}</td>
                <td>{Math.round(r.inputs.SystolicBP)}/{Math.round(r.inputs.DiastolicBP)}</td>
                <td>{Math.round(r.inputs.HeartRate)}</td>
                <td><span className={`pill ${r.level}`}>{LABELS[r.level]}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
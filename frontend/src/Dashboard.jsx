import { useEffect, useState } from "react";
import { Area, AreaChart, CartesianGrid, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "./api";
import { LABELS, MESSAGES } from "./constants";
import { BOT_NAME } from "./botConfig";

const tick = { fill: "var(--grey)", fontSize: 12 };

function Tip({ active, payload, unit }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="tip">
      <div className="tip-t">{payload[0].payload.full}</div>
      {payload.map((p) => (
        <div key={p.dataKey} className="tip-r">
          <i style={{ background: p.color }} />
          <span>{p.name}</span>
          <b>{p.value}{unit}</b>
        </div>
      ))}
    </div>
  );
}

function Chart({ id, title, value, legend, unit, data, areas, marks, band, pad = 10, wide }) {
  const n = data.length;
  const ticks = n <= 5 ? [...Array(n).keys()] : [0, 1, 2, 3, 4].map((k) => Math.round((k * (n - 1)) / 4));
  return (
    <div className={wide ? "card chart-card wide" : "card chart-card"}>
      <div className="chart-head">
        <div>
          <h2>{title}</h2>
          <div className="chart-val">{value}</div>
        </div>
        <div className="legend">
          {legend.map(([name, color]) => (
            <span key={name}><i style={{ background: color }} />{name}</span>
          ))}
        </div>
      </div>

      <div style={{ height: 230 }}>
        <ResponsiveContainer>
          <AreaChart data={data} margin={{ top: 8, right: 10, left: -14, bottom: 0 }}>
            <defs>
              {areas.map((a) => (
                <linearGradient key={a.key} id={`${id}-${a.key}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" style={{ stopColor: a.color, stopOpacity: a.soft ? 0.12 : 0.38 }} />
                  <stop offset="100%" style={{ stopColor: a.color, stopOpacity: 0 }} />
                </linearGradient>
              ))}
            </defs>

            <CartesianGrid vertical={false} stroke="var(--line)" strokeOpacity={0.7} />
            <XAxis dataKey="i" type="number" domain={[0, n - 1]} ticks={ticks}
                   tickFormatter={(i) => data[i]?.label ?? ""} tick={tick}
                   axisLine={false} tickLine={false} tickMargin={10} padding={{ left: 8, right: 8 }} />
            <YAxis tick={tick} axisLine={false} tickLine={false} tickMargin={4} width={46}
                   domain={[(min) => Math.floor(min - pad), (max) => Math.ceil(max + pad)]} />

            {band && (
              <ReferenceArea y1={band[0]} y2={band[1]} ifOverflow="extendDomain"
                             fill="var(--accent)" fillOpacity={0.07} />
            )}
            {marks?.map((m) => (
              <ReferenceLine key={m.y} y={m.y} ifOverflow="extendDomain" stroke="var(--amber)"
                             strokeDasharray="2 5" strokeOpacity={0.7}
                             label={{ value: m.label, position: "insideTopRight", fill: "var(--amber)", fontSize: 11 }} />
            ))}

            <Tooltip content={<Tip unit={unit} />} cursor={{ stroke: "var(--grey)", strokeOpacity: 0.4, strokeWidth: 1 }} />

            {areas.map((a) => (
              <Area key={a.key} dataKey={a.key} name={a.name} type="monotone"
                    stroke={a.color} strokeWidth={a.soft ? 1.8 : 2.4}
                    fill={`url(#${id}-${a.key})`} dot={false}
                    activeDot={{ r: 5, fill: a.color, stroke: "var(--card)", strokeWidth: 2 }} />
            ))}
          </AreaChart>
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

  const chrono = [...rows].reverse();
  const dates = chrono.map((r) => new Date(r.created_at));
  const sameDay = dates.every((d) => d.toDateString() === dates[0].toDateString());
  const series = chrono.map((r, i) => ({
    i,
    label: sameDay
      ? dates[i].toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
      : dates[i].toLocaleDateString(undefined, { day: "numeric", month: "short" }),
    full: dates[i].toLocaleString([], { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }),
    Systolic: Math.round(r.inputs.SystolicBP),
    Diastolic: Math.round(r.inputs.DiastolicBP),
    Heart: Math.round(r.inputs.HeartRate),
    Temp: Number((((r.inputs.BodyTemp - 32) * 5) / 9).toFixed(1)),
  }));

  const last = series[series.length - 1];
  const pink = "#f0507f";
  const maroon = "#b8456b";

  return (
    <>
      <h1 className="page">Dashboard</h1>

      <section className={`result ${latest.level}`}>
        <h2>Latest result · {new Date(latest.created_at).toLocaleString()}</h2>
        <p className="msg">{MESSAGES[latest.level]}</p>
        <button className="primary" onClick={() => go("chat")}>Ask {BOT_NAME} about this</button>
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
          <Chart id="bp" wide title="Blood pressure" unit=" mmHg"
                 value={<>{last.Systolic}/{last.Diastolic} <small>mmHg</small></>}
                 legend={[["Systolic", pink], ["Diastolic", maroon]]}
                 data={series}
                 areas={[
                   { key: "Systolic", name: "Systolic", color: pink },
                   { key: "Diastolic", name: "Diastolic", color: maroon, soft: true },
                 ]}
                 marks={[{ y: 140, label: "High: 140" }]} />

          <Chart id="hr" title="Heart rate" unit=" bpm"
                 value={<>{last.Heart} <small>bpm</small></>}
                 legend={[["Typical 60 to 100", "rgba(240,80,127,.35)"]]}
                 data={series}
                 areas={[{ key: "Heart", name: "Heart rate", color: pink }]}
                 band={[60, 100]} pad={8} />

          <Chart id="tp" title="Temperature" unit=" °C"
                 value={<>{last.Temp} <small>°C</small></>}
                 legend={[["Fever from 38 °C", "var(--amber)"]]}
                 data={series}
                 areas={[{ key: "Temp", name: "Temperature", color: maroon }]}
                 marks={[{ y: 38, label: "Fever: 38" }]} pad={0.4} />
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
                <td><span className="pill {r.level}">{LABELS[r.level]}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
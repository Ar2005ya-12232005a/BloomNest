import { useEffect, useState } from "react";
import { api } from "./api";

const LABELS = {
  urgent: "Urgent",
  contact_doctor: "Contact doctor",
  no_prediction: "Not assessed",
  not_flagged: "No flag",
};

export default function History({ refresh }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/history").then(setRows).catch((e) => setError(e.message));
  }, [refresh]);

  if (error) return <p className="error" role="alert">{error}</p>;
  if (!rows) return <p>Loading…</p>;
  if (rows.length === 0) return <p>No saved checks yet.</p>;

  return (
    <div className="card">
      <h2>Your recent checks</h2>
      <table>
        <thead>
          <tr><th>Date</th><th>BP</th><th>HR</th><th>Result</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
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
  );
}
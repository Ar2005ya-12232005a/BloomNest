import { useState } from "react";
import { api } from "./api";

const EMPTY = { Age: "", SystolicBP: "", DiastolicBP: "", BS: "", BodyTemp: "", HeartRate: "" };

const TITLES = {
  urgent: "Urgent",
  contact_doctor: "Contact your doctor today",
  no_prediction: "Cannot assess these readings",
  not_flagged: "No risk flag",
};

export default function AssessForm({ onDone }) {
  const [v, setV] = useState(EMPTY);
  const [sugarUnit, setSugarUnit] = useState("mg/dL");
  const [tempUnit, setTempUnit] = useState("°C");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError("");
    setResult(null);

    const n = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, Number(x)]));
    if (Object.values(v).some((x) => x.trim() === "") || Object.values(n).some(Number.isNaN)) {
      setError("Please fill in every field with a number.");
      return;
    }

    const body = {
      ...n,
      BS: sugarUnit === "mg/dL" ? n.BS / 18 : n.BS,                  // API expects mmol/L
      BodyTemp: tempUnit === "°C" ? (n.BodyTemp * 9) / 5 + 32 : n.BodyTemp, // API expects °F
    };

    setBusy(true);
    try {
      setResult(await api("/assess", { method: "POST", body }));
      onDone?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <form className="card" onSubmit={submit}>
        <h2>Enter your readings</h2>
        <label>Age (years)
          <input inputMode="decimal" value={v.Age} onChange={set("Age")} />
        </label>
        <div className="row">
          <label>Systolic BP (mmHg)
            <input inputMode="decimal" value={v.SystolicBP} onChange={set("SystolicBP")} />
          </label>
          <label>Diastolic BP (mmHg)
            <input inputMode="decimal" value={v.DiastolicBP} onChange={set("DiastolicBP")} />
          </label>
        </div>
        <label>Blood sugar
          <div className="row">
            <input inputMode="decimal" value={v.BS} onChange={set("BS")} />
            <select value={sugarUnit} onChange={(e) => setSugarUnit(e.target.value)}>
              <option>mg/dL</option>
              <option>mmol/L</option>
            </select>
          </div>
        </label>
        <label>Body temperature
          <div className="row">
            <input inputMode="decimal" value={v.BodyTemp} onChange={set("BodyTemp")} />
            <select value={tempUnit} onChange={(e) => setTempUnit(e.target.value)}>
              <option>°C</option>
              <option>°F</option>
            </select>
          </div>
        </label>
        <label>Heart rate (beats per minute)
          <input inputMode="decimal" value={v.HeartRate} onChange={set("HeartRate")} />
        </label>

        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? "Checking…" : "Check"}</button>
      </form>

      {result && (
        <section className={`result ${result.level}`} role={result.level === "urgent" ? "alert" : "status"}>
          <h2>{TITLES[result.level]}</h2>
          <p className="msg">{result.message}</p>
          {result.reasons.length > 0 && (
            <ul>{result.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
          )}
        </section>
      )}
    </>
  );
}
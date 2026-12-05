import { useState } from "react";
import { api } from "./api";

const EMPTY = { Age: "", SystolicBP: "", DiastolicBP: "", BS: "", BodyTemp: "", HeartRate: "" };

const TITLES = {
  urgent: "Urgent",
  contact_doctor: "Contact your doctor today",
  no_prediction: "Cannot assess these readings",
  not_flagged: "No risk flag",
};

const DANGER_SIGNS = [
  "Severe headache that won't go away",
  "Blurred vision or seeing spots",
  "Pain in the upper belly, just under the ribs",
  "Heavy vaginal bleeding",
  "Baby moving much less than usual",
  "Sudden swelling of face or hands",
  "Trouble breathing or chest pain",
  "A seizure (fit) or fainting",
  "Fluid leaking from the vagina",
];

// [label, min, max] in the units shown on screen
const LIMITS = {
  Age: ["Age", 10, 60],
  SystolicBP: ["Systolic BP", 50, 260],
  DiastolicBP: ["Diastolic BP", 30, 160],
  HeartRate: ["Heart rate", 30, 220],
};
const SUGAR = { "mg/dL": [20, 600], "mmol/L": [1, 35] };
const TEMP = { "°C": [30, 45], "°F": [86, 113] };

export default function AssessForm({ onDone }) {
  const [v, setV] = useState(EMPTY);
  const [signs, setSigns] = useState([]);
  const [sugarUnit, setSugarUnit] = useState("mg/dL");
  const [tempUnit, setTempUnit] = useState("°C");
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setV({ ...v, [k]: e.target.value });
  const toggle = (s) => setSigns(signs.includes(s) ? signs.filter((x) => x !== s) : [...signs, s]);

  function validate(n) {
    for (const [k, [label, lo, hi]] of Object.entries(LIMITS)) {
      if (n[k] < lo || n[k] > hi) return `${label} should be between ${lo} and ${hi}. Please check the number.`;
    }
    if (n.DiastolicBP >= n.SystolicBP) return "Systolic (top number) should be higher than diastolic (bottom number).";
    const [sl, sh] = SUGAR[sugarUnit];
    if (n.BS < sl || n.BS > sh) return `Blood sugar should be between ${sl} and ${sh} ${sugarUnit}. Please check the number.`;
    const [tl, th] = TEMP[tempUnit];
    if (n.BodyTemp < tl || n.BodyTemp > th) return `Temperature should be between ${tl} and ${th} ${tempUnit}. Please check the number.`;
    return "";
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    setResult(null);

    const n = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, Number(x)]));
    if (Object.values(v).some((x) => x.trim() === "") || Object.values(n).some(Number.isNaN)) {
      setError("Please fill in every field with a number.");
      return;
    }
    const problem = validate(n);
    if (problem) {
      setError(problem);
      return;
    }

        const body = {
      ...n,
      BS: sugarUnit === "mg/dL" ? n.BS / 18 : n.BS,
      BodyTemp: tempUnit === "°C" ? (n.BodyTemp * 9) / 5 + 32 : n.BodyTemp,
      symptoms: signs,
    };

        setBusy(true);
    try {
      setResult(await api("/assess", { method: "POST", body }));
      onDone?.();
    } catch (err) {
      if (signs.length > 0) {
        setResult({
          level: "urgent",
          message: "Seek medical care now.",
          reasons: signs.map((s) => `You reported: ${s.toLowerCase()}`),
        });
      } else {
        setError(err.message);
      }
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

        <fieldset className="signs">
          <legend>Right now, do you have any of these?</legend>
          {DANGER_SIGNS.map((s) => (
            <label key={s} className="chk">
              <input type="checkbox" checked={signs.includes(s)} onChange={() => toggle(s)} />
              <span>{s}</span>
            </label>
          ))}
        </fieldset>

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
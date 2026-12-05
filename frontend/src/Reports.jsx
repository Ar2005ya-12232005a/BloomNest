import { useEffect, useRef, useState } from "react";
import { api, upload } from "./api";

export default function Reports({ go }) {
  const [docs, setDocs] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState("");
  const input = useRef(null);

  const load = () => api("/reports").then(setDocs).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  async function onPick(e) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    setError(""); setDone(""); setBusy(true);
    try {
      await upload("/reports", file);
      setDone(`"${file.name}" is ready. You can now ask the chatbot about it.`);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(id) {
    if (!window.confirm("Delete this report? This can't be undone.")) return;
    try { await api(`/reports/${id}`, { method: "DELETE" }); await load(); }
    catch (err) { setError(err.message); }
  }

  return (
    <>
      <h1 className="page">My reports</h1>

      <div className="card">
        <h2>Upload a report</h2>
        <p className="hint">
          PDF or text file, up to 5 MB. Scanned pages and photos aren't supported yet.
          
        </p>
        <input ref={input} type="file" accept=".pdf,.txt,application/pdf,text/plain"
               onChange={onPick} hidden />
        <button className="primary" disabled={busy} onClick={() => input.current.click()}>
          {busy ? "Reading your report…" : "Choose a file"}
        </button>
        {error && <p className="error" role="alert">{error}</p>}
        {done && <p role="status"><strong>{done}</strong></p>}
      </div>

      {docs && docs.length > 0 && (
        <div className="card">
          <h2>Your reports</h2>
          <table>
            <thead><tr><th>File</th><th>Added</th><th></th></tr></thead>
            <tbody>
              {docs.map((d) => (
                <tr key={d.id}>
                  <td className="fname">{d.filename}</td>
                  <td>{new Date(d.created_at).toLocaleDateString()}</td>
                  <td><button className="link" onClick={() => remove(d.id)}>Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          <button className="primary" onClick={() => go("chat")}>Ask the chatbot about my report</button>
        </div>
      )}
    </>
  );
}
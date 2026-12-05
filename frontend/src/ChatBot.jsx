import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { api } from "./api";

const STARTERS = [
  "Explain my latest result in simple words",
  "What does high blood pressure mean in pregnancy?",
  "Which warning signs need urgent care?",
  "What should I ask my doctor?",
];

export default function ChatBot() {
  const [msgs, setMsgs] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const end = useRef(null);

  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, busy]);

  async function send(text) {
    text = text.trim();
    if (!text || busy) return;
    const next = [...msgs, { role: "user", content: text }];
    setMsgs(next);
    setInput("");
    setError("");
    setBusy(true);
    try {
      const body = { messages: next.map(({ role, content }) => ({ role, content })) };
      const r = await api("/chat", { method: "POST", body });
      setMsgs([...next, { role: "assistant", content: r.reply, emergency: r.emergency }]);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="chat">
      <h1 className="page">Chatbot</h1>
      <p className="hint">
        General information only, not medical advice. It can see your latest saved check.
        
      </p>

      <div className="msgs">
        {msgs.length === 0 && (
          <div className="starters">
            {STARTERS.map((s) => (
              <button key={s} className="starter" onClick={() => send(s)}>{s}</button>
            ))}
          </div>
        )}

        {msgs.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="bubble me">{m.content}</div>
          ) : (
            <div key={i} className={`bubble bot md ${m.emergency ? "urgent" : ""}`}>
              <ReactMarkdown>{m.content}</ReactMarkdown>
            </div>
          )
        )}

        {busy && (
          <div className="bubble bot typing" aria-label="Assistant is typing">
            <span /><span /><span />
          </div>
        )}
        <div ref={end} />
      </div>

      {error && <p className="error" role="alert">{error}</p>}
      <form className="composer" onSubmit={(e) => { e.preventDefault(); send(input); }}>
        <input value={input} onChange={(e) => setInput(e.target.value)}
               placeholder="Ask a question…" maxLength={1000} />
        <button className="primary" disabled={busy || !input.trim()}>Send</button>
      </form>
    </div>
  );
}
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { api } from "./api";
import Robot from "./Robot";
import { BOT_NAME } from "./botConfig";

const STARTERS = [
  "Explain my latest result in simple words",
  "What does high blood pressure mean in pregnancy?",
  "Which warning signs need urgent care?",
  "What does my uploaded report say?",
];

export default function ChatBot() {
  const [msgs, setMsgs] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const end = useRef(null);

  useEffect(() => {
    api("/chat/history")
      .then(setMsgs)
      .catch(() => setError("Couldn't load your earlier messages."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, busy]);

  async function send(text) {
    text = text.trim();
    if (!text || busy || loading) return;
    const next = [...msgs, { role: "user", content: text }];
    setMsgs(next);
    setInput("");
    setError("");
    setBusy(true);
    try {
      const body = { messages: next.slice(-10).map(({ role, content }) => ({ role, content })) };
      const r = await api("/chat", { method: "POST", body });
      setMsgs([...next, { role: "assistant", content: r.reply, emergency: r.emergency }]);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function clearChat() {
    if (!window.confirm("Delete your whole chat history?")) return;
    setError("");
    try {
      await api("/chat/history", { method: "DELETE" });
      setMsgs([]);
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <div className="chat">
      <div className="bot-head">
        <span className="bot-avatar big"><Robot size={46} /></span>
        <div>
          <h1 className="page">{BOT_NAME}</h1>
          <p className="bot-sub">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M12 21c-5-3.4-8-6.2-8-9.6A4.4 4.4 0 0 1 12 8.800a4.4 4.4 0 0 1 8 2.600c0 3.400-3 6.200-8 9.600z" />
            </svg>
            Your pregnancy health helper
          </p>
        </div>
      </div>
      <p className="hint">
        I share general information only, not medical advice, and I can see your latest saved check
        and uploaded reports. Your chat is saved to your account until you clear it.
      </p>

      {msgs.length > 0 && (
        <button type="button" className="logout" onClick={clearChat} disabled={busy}>
          Clear chat
        </button>
      )}

      <div className="msgs">
        {!loading && msgs.length === 0 && (
          <div className="welcome">
            <Robot size={72} />
            <h2>Hi, I'm {BOT_NAME}!</h2>
            <p>Ask me about your readings, your reports, or anything about your pregnancy.</p>
            <div className="starters">
              {STARTERS.map((s) => (
                <button key={s} className="starter" onClick={() => send(s)}>{s}</button>
              ))}
            </div>
          </div>
        )}

        {msgs.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="bubble me">{m.content}</div>
          ) : (
            <div key={i} className="botrow">
              <span className="bot-avatar"><Robot size={30} /></span>
              <div className={`bubble bot md ${m.emergency ? "urgent" : ""}`}>
                <ReactMarkdown>{m.content}</ReactMarkdown>
              </div>
            </div>
          )
        )}

        {busy && (
          <div className="botrow">
            <span className="bot-avatar"><Robot size={30} /></span>
            <div className="bubble bot typing" aria-label={`${BOT_NAME} is typing`}>
              <span /><span /><span />
            </div>
          </div>
        )}
        <div ref={end} />
      </div>

      {error && <p className="error" role="alert">{error}</p>}
      <form className="composer" onSubmit={(e) => { e.preventDefault(); send(input); }}>
        <input value={input} onChange={(e) => setInput(e.target.value)}
               placeholder={`Ask ${BOT_NAME} a question…`} maxLength={1000} />
        <button className="primary" disabled={busy || loading || !input.trim()}>Send</button>
      </form>
    </div>
  );
}
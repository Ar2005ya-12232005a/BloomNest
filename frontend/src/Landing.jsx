import "./landing.css";
import Logo from "./Logo";
import AuthForm from "./AuthForm";

function MotherArt() {
  return (
    <svg className="lp-art" viewBox="0 0 400 380" role="img" aria-label="Illustration of a mother cradling her baby bump">
      {/* backdrop */}
      <circle cx="200" cy="200" r="168" fill="#fff" fillOpacity=".08" />
      <circle cx="200" cy="200" r="128" fill="#fff" fillOpacity=".08" />

      {/* sparkles and hearts */}
      <path d="M72 120l5 12 12 5-12 5-5 12-5-12-12-5 12-5z" fill="#fff" fillOpacity=".7" />
      <path d="M332 92l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="#fff" fillOpacity=".6" />
      <path d="M318 214c-6-4-9-8-9-12a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 4-3 8-9 12z" fill="#ff9db9" />
      <path d="M88 252c-5-3-7-6-7-10a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 4-2 7-7 10z" fill="#ff9db9" fillOpacity=".8" />

      {/* hair bun and hair */}
      <circle cx="200" cy="62" r="20" fill="#2a0c18" />
      <circle cx="200" cy="112" r="46" fill="#2a0c18" />

      {/* neck and face */}
      <rect x="189" y="150" width="22" height="22" rx="8" fill="#e8a893" />
      <circle cx="200" cy="124" r="34" fill="#f6c9b8" />
      <path d="M165 118a35 35 0 0 1 70 0c-12-16-56-16-70 0z" fill="#2a0c18" />
      <path d="M186 134q14 10 28 0" fill="none" stroke="#b5604f" strokeWidth="3" strokeLinecap="round" />
      <circle cx="186" cy="124" r="2.6" fill="#2a0c18" />
      <circle cx="214" cy="124" r="2.6" fill="#2a0c18" />
      <circle cx="178" cy="134" r="6" fill="#ff9db9" fillOpacity=".5" />
      <circle cx="222" cy="134" r="6" fill="#ff9db9" fillOpacity=".5" />

      {/* dress */}
      <path d="M148 190q52-26 104 0l22 150q-74 24-148 0z" fill="#f0507f" />
      <circle cx="200" cy="272" r="52" fill="#ff7aa2" />
      <path d="M200 296c-14-9-21-16-21-24a11 11 0 0 1 21-5 11 11 11 0 0 1 21 5c0 8-7 15-21 24z" fill="#fff" />

      {/* arms cradling */}
      <path d="M156 204q-34 70 34 108" fill="none" stroke="#f6c9b8" strokeWidth="15" strokeLinecap="round" />
      <path d="M244 204q34 70-34 108" fill="none" stroke="#f6c9b8" strokeWidth="15" strokeLinecap="round" />
      <circle cx="200" cy="314" r="11" fill="#f6c9b8" />
    </svg>
  );
}

export default function Landing({ onAuth }) {
  return (
    <div className="lp">
      <section className="lp-hero">
        <div className="lp-top">
          <Logo light size={40} />
        </div>

        <div className="lp-copy">
          <h1>Pregnancy health, made clear.</h1>
          <p>Simple answers from your everyday readings.</p>
          <div className="lp-tags">
            <span>Check</span>
            <span>Track</span>
            <span>Ask</span>
          </div>
        </div>

        <MotherArt />

        <p className="lp-foot">Not a diagnosis. Not a substitute for medical advice.</p>
      </section>

      <section className="lp-auth">
        <div className="lp-auth-inner">
          <AuthForm onAuth={onAuth} />
        </div>
      </section>
    </div>
  );
}
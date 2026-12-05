import { Link } from "react-router-dom";
import "./landing.css";
import Logo from "./Logo";
import AssessForm from "./AssessForm";

export default function QuickCheck() {
  return (
    <div className="qc">
      <header className="qc-head">
        <Link to="/" aria-label="Back to home"><Logo size={34} /></Link>
        <Link to="/" className="qc-login">Log in</Link>
      </header>

      <main className="qc-main">
        <h1>Quick check</h1>
        <p className="qc-sub">Results aren't saved. Log in to track your readings over time.</p>
        <AssessForm />
        <p className="qc-note">
          Not a diagnosis. If you feel very unwell, seek medical care straight away.
        </p>
      </main>
    </div>
  );
}
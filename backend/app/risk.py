from pathlib import Path
import json
import pandas as pd
from xgboost import XGBClassifier

MODELS = Path(__file__).parent.parent / "models"
model = XGBClassifier()
model.load_model(MODELS / "risk_model.json")
meta = json.loads((MODELS / "risk_meta.json").read_text())
features, t = meta["features"], meta["threshold"]

LIMITS = {"Age": (18, 60), "SystolicBP": (70, 200), "DiastolicBP": (40, 140),
          "BS": (3, 19), "BodyTemp": (97, 103), "HeartRate": (58, 100)}

MESSAGES = {
    "urgent": "Seek medical care now.",
    "contact_doctor": "Please contact your doctor today.",
    "no_prediction": "These readings can't be assessed. Check them, and contact your doctor if they are correct.",
    "not_flagged": "No risk flag from these readings. If you feel unwell, contact your doctor.",
}

def _result(level, reasons, score=None):
    return {"level": level, "message": MESSAGES[level], "reasons": reasons, "score": score}

def assess(v: dict) -> dict:
    urgent, soon = [], []
    if v["SystolicBP"] >= 160 or v["DiastolicBP"] >= 110:
        urgent.append("severe blood pressure")
    elif v["SystolicBP"] >= 140 or v["DiastolicBP"] >= 90:
        soon.append("high blood pressure")
    if v["BodyTemp"] >= 100.4:
        soon.append("fever")

    if urgent:
        return _result("urgent", urgent + soon)

    outside = [f for f, (lo, hi) in LIMITS.items() if not lo <= v[f] <= hi]
    if outside:
        level = "contact_doctor" if soon else "no_prediction"
        return _result(level, soon + [f"{f} outside supported range" for f in outside])

    p = float(model.predict_proba(pd.DataFrame([v])[features])[0, 1])
    if p >= t:
        soon.append("model flagged high risk")
    return _result("contact_doctor" if soon else "not_flagged", soon, round(p, 2))

from app.risk import assess

BASE = dict(Age=25, SystolicBP=110, DiastolicBP=70, BS=6.5, BodyTemp=98, HeartRate=74)

# --- original tests ---
def test_normal():
    assert assess(BASE)["level"] == "not_flagged"

def test_severe_bp():
    assert assess({**BASE, "SystolicBP": 160, "DiastolicBP": 110})["level"] == "urgent"

def test_fever():
    assert assess({**BASE, "BodyTemp": 101})["level"] == "contact_doctor"

def test_invalid_age():
    assert assess({**BASE, "Age": 325})["level"] == "no_prediction"

# --- new tests ---
def test_high_bp_only():
    assert assess({**BASE, "SystolicBP": 145})["level"] == "contact_doctor"

def test_high_bp_plus_out_of_range():
    r = assess({**BASE, "SystolicBP": 145, "HeartRate": 130})
    assert r["level"] == "contact_doctor"

def test_urgent_with_out_of_range():
    assert assess({**BASE, "SystolicBP": 170, "Age": 325})["level"] == "urgent"

def test_temp_boundaries():
    assert assess({**BASE, "BodyTemp": 103})["level"] == "contact_doctor"    # fever, in range
    assert assess({**BASE, "BodyTemp": 103.1})["level"] == "contact_doctor"  # fever, out of range

def test_score_present_when_model_runs():
    assert assess(BASE)["score"] is not None

def test_no_score_when_urgent():
    assert assess({**BASE, "DiastolicBP": 115})["score"] is None
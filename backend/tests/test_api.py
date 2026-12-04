from fastapi.testclient import TestClient
from app.main import app

BASE = dict(Age=25, SystolicBP=110, DiastolicBP=70, BS=6.5, BodyTemp=98, HeartRate=74)
client = TestClient(app)

def test_api_ok():
    r = client.post("/assess", json=BASE)
    assert r.status_code == 200 and r.json()["level"] == "not_flagged"

def test_api_missing_field():
    bad = {k: v for k, v in BASE.items() if k != "Age"}
    assert client.post("/assess", json=bad).status_code == 422

def test_health():
    assert client.get("/health").json() == {"status": "ok"}

def test_api_rejects_nan():
    body = '{"Age": NaN, "SystolicBP": 110, "DiastolicBP": 70, "BS": 6.5, "BodyTemp": 98, "HeartRate": 74}'
    r = client.post("/assess", content=body, headers={"Content-Type": "application/json"})
    assert r.status_code == 422
import uuid
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)
READING = dict(Age=25, SystolicBP=110, DiastolicBP=70, BS=6.5, BodyTemp=98, HeartRate=74)


def new_creds():
    return {"email": f"{uuid.uuid4().hex[:10]}@bloomnest-test.org", "password": "correct-horse-1"}


def auth(token):
    return {"Authorization": f"Bearer {token}"}


def test_register_login_me():
    c = new_creds()
    assert client.post("/auth/register", json=c).status_code == 200
    token = client.post("/auth/login", json=c).json()["access_token"]
    assert client.get("/auth/me", headers=auth(token)).json()["email"] == c["email"]


def test_wrong_password():
    c = new_creds()
    client.post("/auth/register", json=c)
    assert client.post("/auth/login", json={**c, "password": "wrong-password"}).status_code == 401


def test_duplicate_email():
    c = new_creds()
    client.post("/auth/register", json=c)
    assert client.post("/auth/register", json=c).status_code == 409


def test_short_password_rejected():
    c = {**new_creds(), "password": "short"}
    assert client.post("/auth/register", json=c).status_code == 422


def test_history_requires_login():
    assert client.get("/history").status_code == 401


def test_bad_token_does_not_block_assess():
    r = client.post("/assess", json=READING, headers=auth("garbage"))
    assert r.status_code == 200


def test_history_saved_when_logged_in():
    c = new_creds()
    token = client.post("/auth/register", json=c).json()["access_token"]
    client.post("/assess", json=READING, headers=auth(token))
    h = client.get("/history", headers=auth(token)).json()
    assert len(h) == 1 and h[0]["level"] == "not_flagged"
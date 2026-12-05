import uuid
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def token():
    c = {"email": f"{uuid.uuid4().hex[:10]}@bloomnest-test.org", "password": "correct-horse-1"}
    return client.post("/auth/register", json=c).json()["access_token"]


def test_chat_requires_login():
    r = client.post("/chat", json={"messages": [{"role": "user", "content": "hi"}]})
    assert r.status_code == 401


def test_emergency_gets_fixed_reply_without_model():
    r = client.post("/chat", headers={"Authorization": f"Bearer {token()}"},
                    json={"messages": [{"role": "user", "content": "I have severe chest pain"}]})
    assert r.status_code == 200 and r.json()["emergency"] is True
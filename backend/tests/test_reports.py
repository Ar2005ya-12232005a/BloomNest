import uuid
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def creds():
    return {"email": f"{uuid.uuid4().hex[:10]}@bloomnest-test.org", "password": "correct-horse-1"}


def auth(token):
    return {"Authorization": f"Bearer {token}"}


def token():
    return client.post("/auth/register", json=creds()).json()["access_token"]


REPORT = ("Antenatal report. Hemoglobin: 10.2 g/dL, mildly low. "
          "Blood pressure: 118/76 mmHg. Advice: iron-rich diet, review in 4 weeks.").encode()


def test_reports_require_login():
    assert client.get("/reports").status_code == 401


def test_upload_and_list():
    t = token()
    r = client.post("/reports", headers=auth(t), files={"file": ("r.txt", REPORT, "text/plain")})
    assert r.status_code == 200
    assert len(client.get("/reports", headers=auth(t)).json()) == 1


def test_bad_file_type_rejected():
    r = client.post("/reports", headers=auth(token()), files={"file": ("x.exe", b"A" * 100, "application/octet-stream")})
    assert r.status_code == 422


def test_users_cannot_see_or_delete_each_others_reports():
    a, b = token(), token()
    doc = client.post("/reports", headers=auth(a), files={"file": ("r.txt", REPORT, "text/plain")}).json()
    assert client.get("/reports", headers=auth(b)).json() == []
    assert client.delete(f"/reports/{doc['id']}", headers=auth(b)).status_code == 404
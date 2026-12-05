# 🌸 Bloom Nest

**A maternal health companion: risk screening from everyday readings, a personal dashboard, and an AI assistant that can answer questions about your uploaded medical reports.**

![Python](https://img.shields.io/badge/Python-3.13-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-Vite-61DAFB?logo=react&logoColor=black)
![XGBoost](https://img.shields.io/badge/XGBoost-ML-EC6B23)
![Tests](https://img.shields.io/badge/tests-pytest-0A9EDC?logo=pytest&logoColor=white)

> ⚠️ **Not a medical device.** Bloom Nest is a portfolio project. It does not diagnose and must not replace professional medical advice.

<!-- Add a screenshot or GIF here: docs/screenshots/dashboard.png -->
<!-- ![Bloom Nest dashboard](docs/screenshots/dashboard.png) -->

---

## What it does

| Feature | Details |
|---|---|
| **Risk screening** | Enter age, blood pressure, blood sugar, temperature and heart rate. Get one of four outcomes: *urgent*, *contact your doctor*, *no flag*, or *can't assess*. |
| **Dashboard** | Saved checks, trend charts for blood pressure, heart rate and temperature, and a history table. |
| **Chatbot (Bloom)** | A friendly assistant that explains your latest result in plain language. It runs on Groq (`gpt-oss-120b`). |
| **Report Q&A (RAG)** | Upload a PDF or text report. Ask questions and get answers grounded in your own document. |
| **Authentication** | Sign up and log in with JWT and bcrypt-hashed passwords. All data is private per user. |

## Safety-first design

Health software must fail safely, so these rules were built in on purpose:

- **The ML model never gets the last word.** Hard clinical rules (for example BP ≥ 160/110) run first and return *urgent* without calling the model.
- **Out-of-range inputs aren't guessed at.** Values outside the training distribution return *can't assess* instead of a made-up score.
- **Emergency wording bypasses the LLM.** Messages like "severe headache" or "baby not moving" get a fixed, immediate "seek care now" reply.
- **The LLM can't downplay a result.** The system prompt forces it to respect the rules-based risk level, and a normal value in an uploaded report never cancels a high current reading.
- **Saving history can never block a safety message.** `/assess` works even if the database write fails.
- **Reports are treated as data, not instructions**, which mitigates prompt injection from uploaded files.
- **Per-user isolation.** Every report query is filtered by `user_id`, and tests verify one user can't read or delete another's report.

## Architecture

```
React + Vite (frontend)
        │  JSON over HTTPS (JWT Bearer)
        ▼
FastAPI (backend)
 ├── /auth/*       register · login · me        (bcrypt + JWT)
 ├── /assess       rules → XGBoost model        (guests allowed)
 ├── /history      saved checks                 (SQLite via SQLAlchemy)
 ├── /reports      upload · list · delete       (pypdf → chunks)
 └── /chat         emergency check → context → LLM
                         │
                         ├── latest check + risk level
                         └── RAG: TF-IDF retrieval over the user's own report chunks
```

## Tech stack

**Backend:** Python, FastAPI, SQLAlchemy, SQLite (swappable to MySQL/PostgreSQL via `DATABASE_URL`), PyJWT, bcrypt, Pydantic
**ML:** XGBoost, scikit-learn, pandas
**RAG:** pypdf, TF-IDF retrieval (scikit-learn)
**LLM:** Groq API (OpenAI-compatible), `openai/gpt-oss-120b`
**Frontend:** React, Vite, React Router, Recharts, react-markdown
**Testing:** pytest, FastAPI TestClient

## The model

- **Data:** two public maternal-health datasets (Mendeley and UCI) merged into about 1,245 rows, roughly 38% labelled high risk.
- **Features:** Age, SystolicBP, DiastolicBP, BS (mmol/L), BodyTemp (°F), HeartRate.
- **Model:** XGBoost classifier, exported to portable JSON (`risk_model.json`) with a tuned decision threshold (`risk_meta.json`). The threshold is deliberately low to favour recall.

| Metric (threshold 0.16) | High-risk class |
|---|---|
| Recall | 0.97 |
| Precision | 0.78 |

> These figures were measured on the full dataset, including training rows, so they are optimistic. <!-- TODO: replace with held-out / cross-validated numbers from ml/notebooks. -->

## Getting started

**Prerequisites:** Python 3.11+, Node 18+, and a free [Groq API key](https://console.groq.com).

### 1. Backend

```powershell
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

Create `backend/.env`:

```
SECRET_KEY=<run: python -c "import secrets; print(secrets.token_hex(32))">
XAI_API_KEY=<your Groq key, starts with gsk_>
XAI_MODEL=openai/gpt-oss-120b
```

```powershell
uvicorn app.main:app --reload
```

API docs: http://127.0.0.1:8000/docs

### 2. Frontend

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

### 3. Tests

```powershell
cd backend
python -m pytest -q
```

## Project structure

```
BloomNest/
├── backend/
│   ├── app/
│   │   ├── main.py        # routes, CORS, validation
│   │   ├── risk.py        # rules + model inference
│   │   ├── auth.py        # JWT + bcrypt
│   │   ├── chat.py        # chatbot, emergency guard, prompts
│   │   ├── reports.py     # upload / list / delete
│   │   ├── db.py          # SQLAlchemy models
│   │   └── rag/           # ingest (PDF → chunks) and retrieve (TF-IDF)
│   ├── models/            # risk_model.json, risk_meta.json
│   └── tests/
├── frontend/src/          # Landing, Dashboard, AssessForm, ChatBot, Reports
├── ml/                    # notebooks and training (data not committed)
└── docs/
```

## Limitations and roadmap

**Known limitations**
- Scanned reports and photos are not supported (no OCR yet).
- Retrieval is keyword-based, so it can miss paraphrases.
- The model was trained on small public datasets and is not clinically validated.
- Chat history isn't saved, and there is no rate limiting or email verification yet.

**Roadmap**
- [ ] OCR for scanned reports
- [ ] Embedding-based retrieval
- [ ] Rate limiting and password reset
- [ ] httpOnly cookie auth
- [ ] Held-out model evaluation with calibration
- [ ] Docker and deployment

## Privacy

Uploaded reports and readings are stored in the database, and relevant excerpts are sent to the LLM provider (Groq) to generate answers. A production deployment would need HTTPS, encryption at rest, explicit consent and a privacy policy.

## Disclaimer

Bloom Nest is for educational and demonstration purposes only. It is not a medical device and gives no medical advice. If you feel unwell, contact a healthcare professional or your local emergency number.

## Author

**Arya Sankar Ram TS** · [LinkedIn](https://www.linkedin.com/in/aryasankarramts) · [GitHub](https://github.com/Ar2005ya-12232005a)


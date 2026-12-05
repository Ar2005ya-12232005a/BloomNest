# 🌸 Bloom Nest

**A maternal health companion: risk screening from everyday readings, a dashboard and visual insights, and an AI assistant that can answer questions about your uploaded medical reports.**

![Python](https://img.shields.io/badge/Python-3.13-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-Vite-61DAFB?logo=react&logoColor=black)
![XGBoost](https://img.shields.io/badge/XGBoost-ML-EC6B23)
![Tests](https://img.shields.io/badge/tests-pytest-0A9EDC?logo=pytest&logoColor=white)

> ⚠️ **Not a medical device.** Bloom Nest is a portfolio project. It does not diagnose and must not replace professional medical advice.

## Screenshots

### Dashboard
![Bloom Nest dashboard](frontend/public/Dashboard.png)

### New check
![New check form](frontend/public/Newcheck.png)

### Insights
![Insights page](frontend/public/Insights.png)

### Reports
![Reports page](frontend/public/Reports.png)

### Chatbot
![Petal chatbot](frontend/public/Petal.png)

---

## What it does

| Feature | Details |
|---|---|
| **Risk screening** | Enter age, blood pressure, blood sugar (mg/dL or mmol/L), temperature (°C or °F) and heart rate. Get one of four outcomes: *urgent*, *contact your doctor*, *no flag*, or *can't assess*. |
| **Danger-sign checklist** | Ticking any warning symptom returns *urgent*, whatever the numbers say. |
| **Dashboard** | Saved checks, trend charts for blood pressure, heart rate and temperature, and a history table. |
| **Insights** | A visual summary with colour-zone gauges, a result ring and a check-by-check timeline. |
| **Chatbot (Bloom)** | A friendly assistant that explains your latest result in plain language, with saved history you can clear. Runs on Groq (`gpt-oss-120b`). |
| **Report Q&A (RAG)** | Upload a PDF or text report and ask questions about it. Relevant excerpts are given to the model as context. |
| **Authentication** | Sign up and log in with JWT and bcrypt-hashed passwords. Data is scoped to each account. |

## Safety-first design

Health software must fail safely, so these rules were built in on purpose:

- **The ML model never gets the last word.** Severe blood pressure (160/110 or higher, either number) and reported danger signs always return *urgent*.
- **Out-of-range inputs aren't guessed at.** Values outside the model's supported ranges are not scored. Warning rules still apply.
- **Emergency wording bypasses the LLM.** Messages like "severe headache" or "baby not moving" get a fixed "get help now" reply.
- **The LLM is told never to downplay a result.** The system prompt gives the latest check and its risk level priority over values in an uploaded report.
- **Saving history doesn't block a safety message.** Results and chat replies are returned even if saving fails.
- **Reports are treated as data, not instructions**, which reduces the risk of prompt injection from uploaded files.
- **Per-user isolation.** Report queries are filtered by `user_id`, and tests check that one user can't read or delete another's report.

## Architecture

```
React + Vite (frontend)
        │  JSON over HTTPS (JWT Bearer)
        ▼
FastAPI (backend)
 ├── /auth/*       register · login · me        (bcrypt + JWT)
 ├── /assess       rules → XGBoost model        (guests allowed)
 ├── /history      saved checks                 (SQLAlchemy)
 ├── /reports      upload · list · delete       (pypdf → chunks)
 └── /chat         emergency check → context → LLM   (+ /chat/history)
                         │
                         ├── latest check + risk level
                         └── RAG: TF-IDF retrieval over the user's own report chunks
```

## Tech stack

**Backend:** Python, FastAPI, SQLAlchemy, SQLite locally, PostgreSQL through `DATABASE_URL`, PyJWT, bcrypt, Pydantic
**ML:** XGBoost, scikit-learn, pandas
**RAG:** pypdf, TF-IDF retrieval (scikit-learn)
**LLM:** Groq API (OpenAI-compatible), `openai/gpt-oss-120b`
**Frontend:** React, Vite, React Router, Recharts, react-markdown
**Testing:** pytest, FastAPI TestClient

## The model

- **Data:** two public maternal-health datasets ([UCI](https://archive.ics.uci.edu/dataset/863) and [Mendeley](https://data.mendeley.com/datasets/p5w98dvbbk/1)) merged and cleaned into 1,245 rows, about 38% labelled high risk.
- **Features:** Age, SystolicBP, DiastolicBP, BS (mmol/L), BodyTemp (°F), HeartRate.
- **Model:** XGBoost classifier, exported to portable JSON (`risk_model.json`). Compared with Logistic Regression, Random Forest and a neural network.
- **Threshold:** 0.16 (`risk_meta.json`), chosen using cross-validation on training data to favour recall.

| Metric (held-out test set, 249 rows, threshold 0.16) | Score |
|---|---|
| High-risk recall | 0.94 |
| High-risk precision | 0.77 |
| Accuracy | 0.87 |

Cross-validated ROC AUC on the training data was 0.958. Performance differs by source: precision on UCI test rows was only 0.46. These figures describe the model alone, without the safety rules, and are not clinical validation.

## Getting started

**Prerequisites:** Python 3.13, Node 18+, and a free [Groq API key](https://console.groq.com).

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
# optional, for deployment
DATABASE_URL=<PostgreSQL connection string>
FRONTEND_URL=<allowed frontend origin>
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
│   │   ├── history.py     # saved chat history
│   │   ├── db.py          # SQLAlchemy models
│   │   └── rag/           # ingest (PDF → chunks) and retrieve (TF-IDF)
│   ├── models/            # risk_model.json, risk_meta.json
│   └── tests/
├── frontend/src/          # Landing, Dashboard, AssessForm, Insights, ChatBot, Reports
├── ml/                    # notebooks and training (data not committed)
└── docs/
```

## Limitations and roadmap

**Known limitations**
- Scanned reports and photos are not supported (no OCR yet).
- Retrieval is keyword-based, so it can miss paraphrases.
- The model was trained on small public datasets and is not clinically validated.
- There is no rate limiting, email verification or account deletion yet.

**Roadmap**
- [ ] OCR for scanned reports
- [ ] Embedding-based retrieval
- [ ] Rate limiting and password reset
- [ ] httpOnly cookie auth
- [ ] Probability calibration and external validation
- [ ] Clinical review of safety rules
- [ ] User interviews and usability testing
- [ ] Docker and deployment

## Privacy

Report content, readings and chat messages are stored in the database. Chat messages, your latest check and relevant report excerpts are sent to the LLM provider (Groq) to generate answers. Chat history can be cleared in the app. A production deployment would need HTTPS, encryption at rest, explicit consent and a privacy policy.

## Disclaimer

Bloom Nest is for educational and demonstration purposes only. It is not a medical device and gives no medical advice. If you feel unwell, contact a healthcare professional or your local emergency number.

## Author

**Arya Sankar Ram TS** · [LinkedIn](https://www.linkedin.com/in/aryasankarramts) · [GitHub](https://github.com/Ar2005ya-12232005a)
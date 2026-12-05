# Bloom Nest

**A pregnancy health companion that combines machine learning with safety rules to help women know when to seek care.**

> ⚠️ Prototype for educational and portfolio purposes. It is not a medical device and does not diagnose. If you feel unwell, contact a doctor.

## Problem

Between antenatal check-ups, it can be hard to tell which readings need urgent attention.

## Features

| Feature | What it does |
|---|---|
| **New check** | Takes age, blood pressure, blood sugar, temperature and heart rate, and returns a colour-coded result |
| **ML risk model** | XGBoost classifier that flags high-risk readings |
| **Safety rules** | Fixed rules catch severe blood pressure, high blood pressure and fever |
| **Input validation** | The model does not score values outside its supported range |
| **Chatbot** | Conversational help inside the app |
| **Dashboard** | Gives users a view of their health information |
| **Encryption** | Protects user data |

## Result levels

| Colour | Meaning | Triggered by |
|---|---|---|
| 🔴 Red | Seek medical care now | Systolic ≥ 160 **or** diastolic ≥ 110 |
| 🟠 Amber | Contact your doctor | BP ≥ 140/90 (either number), temperature ≥ 38 °C (100.4 °F), or model flag |
| 🟢 Green | No risk flag from these readings | No rule or model flag |
| ⚪ Grey | Can't assess | Input outside the supported range, with no warning rule triggered |

## How a check works

```mermaid
flowchart TD
    A[User readings] --> B{Severe BP?}
    B -- Yes --> R[Red: urgent]
    B -- No --> C{All inputs in range?}
    C -- No --> D{High BP or fever?}
    D -- Yes --> M[Amber: contact doctor]
    D -- No --> G[Grey: can't assess]
    C -- Yes --> E[XGBoost model + warning rules]
    E -- Any flag --> M
    E -- No flag --> N[Green: no risk flag]
```

## Model performance

Data: 1,245 cleaned records merged from the [UCI Maternal Health Risk](https://archive.ics.uci.edu/dataset/863) and [Mendeley Maternal Health Risk Assessment](https://data.mendeley.com/datasets/p5w98dvbbk/1) (CC BY 4.0) datasets.

| Metric | Score |
|---|---|
| High-risk recall (test) | **0.94** |
| High-risk precision (test) | 0.77 |
| Accuracy (test, 249 records) | 0.87 |
| ROC AUC (cross-validation) | 0.958 |

- Compared Logistic Regression, Random Forest, XGBoost and a neural network
- Set the decision threshold to **0.16** using training data, favouring fewer missed high-risk cases
- Model scores above exclude the safety rules

## Test scenarios

Units: blood sugar in mg/dL, temperature in °C.

| # | Age | Systolic | Diastolic | Sugar | Temp | Heart rate | Expected result |
|---|---|---|---|---|---|---|---|
| 1 | 25 | 110 | 70 | 117 | 36.7 | 74 | 🟢 No risk flag (with score) |
| 2 | 25 | 165 | 105 | 117 | 36.7 | 74 | 🔴 Urgent |
| 3 | 25 | 120 | 112 | 117 | 36.7 | 74 | 🔴 Urgent (diastolic alone) |
| 4 | 25 | 145 | 92 | 117 | 36.7 | 74 | 🟠 High BP |
| 5 | 25 | 110 | 70 | 117 | 38.5 | 74 | 🟠 Fever |
| 6 | 25 | 145 | 92 | 117 | 36.7 | 130 | 🟠 High BP, heart rate out of range |
| 7 | 25 | 110 | 70 | 117 | 40 | 74 | 🟠 Fever, temperature out of range |
| 8 | 25 | 110 | 70 | 117 | 36.7 | 130 | ⚪ Heart rate out of range |
| 9 | 325 | 110 | 70 | 117 | 36.7 | 74 | ⚪ Invalid age |
| 10 | 70 | 170 | 100 | 117 | 36.7 | 74 | 🔴 Urgent overrides out-of-range |

## Tech stack

**ML:** Python, pandas, scikit-learn, XGBoost, Google Colab  
**Backend:** FastAPI, Uvicorn, pytest

## Run the backend

```powershell
cd backend
python -m venv C:\venvs\bloomnest
C:\venvs\bloomnest\Scripts\Activate.ps1
pip install -r requirements.txt pytest
python -m pytest -q
uvicorn app.main:app --reload
```

API docs: http://127.0.0.1:8000/docs  
The API expects blood sugar in **mmol/L** and temperature in **°F**.

## Product decisions

- **Recall over accuracy:** a missed high-risk case costs more than a false alert
- **Rules before the model:** scenario testing showed the model barely flagged 160/110
- **Simpler model kept:** extra tuning gave no meaningful AUC gain
- **Dataset rejected:** one source had identifiable patient data, a non-commercial licence and incompatible features

## Limitations

- Not clinically validated; safety thresholds need review by a gynaecologist
- Small public dataset; precision on the UCI test records was only 0.46
- Supported model ranges: age 18–60, BP 70–200 / 40–140, sugar 3–19 mmol/L, temperature 97–103 °F, heart rate 58–100

## Roadmap

- Clinical review and symptom-based danger signs
- Better data through a consented clinic partnership
- Cited answers from health guidelines (RAG)
- Hindi and Hinglish support

## Author

**Arya Sankar Ram TS**
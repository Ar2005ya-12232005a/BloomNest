import os
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth import (create_token, current_user, current_user_optional,
                      hash_password, verify_password)
from app.chat import router as chat_router
from app.db import Assessment, Base, User, engine, get_db
from app.reports import router as reports_router
from app.risk import MESSAGES, assess
from app.history import router as history_router

Base.metadata.create_all(engine)

app = FastAPI(title="Bloom Nest API")
app.include_router(chat_router)
app.include_router(reports_router)
app.include_router(history_router)


@app.exception_handler(RequestValidationError)
async def validation_error_handler(request: Request, exc: RequestValidationError):
    errors = [{"loc": e["loc"], "msg": e["msg"], "type": e["type"]} for e in exc.errors()]
    return JSONResponse(status_code=422, content={"detail": errors})


app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("FRONTEND_URL", "http://localhost:5173,http://localhost:3000").split(","),
    allow_methods=["GET", "POST", "DELETE"],
    allow_headers=["*"],
)


class Reading(BaseModel):
    Age: float = Field(allow_inf_nan=False)
    SystolicBP: float = Field(allow_inf_nan=False)
    DiastolicBP: float = Field(allow_inf_nan=False)
    BS: float = Field(allow_inf_nan=False)         # mmol/L
    BodyTemp: float = Field(allow_inf_nan=False)   # Fahrenheit
    HeartRate: float = Field(allow_inf_nan=False)
    symptoms: list[Annotated[str, Field(max_length=100)]] = Field(default_factory=list, max_length=12)


class RegisterBody(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=64)


class LoginBody(BaseModel):
    email: EmailStr
    password: str = Field(max_length=64)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/auth/register")
def register(b: RegisterBody, db: Session = Depends(get_db)):
    email = b.email.lower()
    if db.scalar(select(User).where(User.email == email)):
        raise HTTPException(status_code=409, detail="An account with this email already exists")
    user = User(email=email, password_hash=hash_password(b.password))
    db.add(user)
    db.commit()
    return {"access_token": create_token(user.id), "user": {"email": user.email}}


@app.post("/auth/login")
def login(b: LoginBody, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == b.email.lower()))
    if not user or not verify_password(b.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Incorrect email or password")
    return {"access_token": create_token(user.id), "user": {"email": user.email}}


@app.get("/auth/me")
def me(user: User = Depends(current_user)):
    return {"email": user.email}


@app.post("/assess")
def run(
    r: Reading,
    user: User | None = Depends(current_user_optional),
    db: Session = Depends(get_db),
):
    data = r.model_dump()
    symptoms = data.pop("symptoms")
    result = assess(data)

    if symptoms:  # symptoms always outrank the numbers
        result = {
            "level": "urgent",
            "message": MESSAGES["urgent"],
            "reasons": [f"You reported: {s.lower()}" for s in symptoms] + result["reasons"],
            "score": result["score"],
        }

    if user:
        try:  # saving history must never block a safety message
            db.add(Assessment(user_id=user.id, inputs={**data, "symptoms": symptoms},
                              level=result["level"], score=result["score"]))
            db.commit()
        except Exception:
            db.rollback()
    return result


@app.get("/history")
def history(user: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = db.scalars(
        select(Assessment).where(Assessment.user_id == user.id)
        .order_by(Assessment.id.desc()).limit(50)
    )
    return [{"id": a.id, "created_at": a.created_at.isoformat() + "Z",
             "inputs": a.inputs, "level": a.level} for a in rows]
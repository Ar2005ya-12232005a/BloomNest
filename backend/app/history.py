from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import Column, DateTime, Integer, String, Text, delete, select
from sqlalchemy.orm import Session

from app.auth import current_user
from app.db import Base, User, get_db

router = APIRouter()


def _now():
    # naive UTC, matching the other tables
    return datetime.now(timezone.utc).replace(tzinfo=None)


class ChatMessage(Base):
    __tablename__ = "chat_messages"
    id = Column(Integer, primary_key=True)
    user_id = Column(Integer, index=True, nullable=False)
    role = Column(String(10), nullable=False)
    content = Column(Text, nullable=False)
    created_at = Column(DateTime, default=_now)


def save_chat(db: Session, user_id: int, question: str, reply: str):
    try:  # a save failure must never block a safety reply
        db.add(ChatMessage(user_id=user_id, role="user", content=question))
        db.add(ChatMessage(user_id=user_id, role="assistant", content=reply))
        db.commit()
    except Exception as e:
        db.rollback()
        print("CHAT SAVE ERROR:", repr(e))


@router.get("/chat/history")
def get_history(user: User = Depends(current_user), db: Session = Depends(get_db)):
    rows = db.scalars(select(ChatMessage).where(ChatMessage.user_id == user.id)
                      .order_by(ChatMessage.id.desc()).limit(30)).all()
    return [{"role": m.role, "content": m.content,
             "emergency": m.role == "assistant" and m.content.startswith("What you're describing")}
            for m in reversed(rows)]


@router.delete("/chat/history")
def clear_history(user: User = Depends(current_user), db: Session = Depends(get_db)):
    db.execute(delete(ChatMessage).where(ChatMessage.user_id == user.id))
    db.commit()
    return {"ok": True}
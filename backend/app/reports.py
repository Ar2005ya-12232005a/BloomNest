from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.auth import current_user
from app.db import Chunk, Document, User, get_db
from app.rag.ingest import chunk_text, extract_text

router = APIRouter()

MAX_BYTES = 5 * 1024 * 1024
MAX_DOCS = 10


@router.post("/reports")
async def upload_report(
    file: UploadFile = File(...),
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    if db.scalar(select(func.count()).select_from(Document).where(Document.user_id == user.id)) >= MAX_DOCS:
        raise HTTPException(status_code=409, detail=f"You can keep up to {MAX_DOCS} reports. Delete one first.")

    data = await file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise HTTPException(status_code=413, detail="File is too large (5 MB maximum).")

    name = (file.filename or "report")[:120]
    try:
        text = extract_text(data, name)
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))

    chunks = chunk_text(text)
    if not chunks:
        raise HTTPException(status_code=422, detail="I couldn't find readable text in this file.")

    doc = Document(user_id=user.id, filename=name, char_count=len(text))
    db.add(doc)
    db.flush()
    db.add_all([Chunk(document_id=doc.id, user_id=user.id, idx=i, text=c) for i, c in enumerate(chunks)])
    db.commit()
    return {"id": doc.id, "filename": doc.filename, "chunks": len(chunks)}


@router.get("/reports")
def list_reports(user: User = Depends(current_user), db: Session = Depends(get_db)):
    docs = db.scalars(select(Document).where(Document.user_id == user.id).order_by(Document.id.desc()))
    return [{"id": d.id, "filename": d.filename, "created_at": d.created_at.isoformat() + "Z"} for d in docs]


@router.delete("/reports/{doc_id}")
def delete_report(doc_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    doc = db.get(Document, doc_id)
    if not doc or doc.user_id != user.id:
        raise HTTPException(status_code=404, detail="Report not found")
    db.execute(delete(Chunk).where(Chunk.document_id == doc.id))
    db.delete(doc)
    db.commit()
    return {"deleted": True}
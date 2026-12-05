from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import Chunk, Document


def search(db: Session, user_id: int, query: str, k: int = 4, min_score: float = 0.05):
    """Returns [(filename, text)] from THIS user's reports only."""
    rows = db.execute(
        select(Chunk.text, Document.filename, Document.id)
        .join(Document, Document.id == Chunk.document_id)
        .where(Chunk.user_id == user_id)
        .order_by(Document.id.desc(), Chunk.idx)
    ).all()
    if not rows:
        return []

    texts = [r[0] for r in rows]
    try:
        matrix = TfidfVectorizer(stop_words="english", ngram_range=(1, 2),
                                 sublinear_tf=True).fit_transform(texts + [query])
        scores = cosine_similarity(matrix[-1], matrix[:-1]).ravel()
    except ValueError:  # empty vocabulary
        scores = [0.0] * len(texts)

    order = sorted(range(len(texts)), key=lambda i: scores[i], reverse=True)[:k]
    hits = [(rows[i][1], texts[i]) for i in order if scores[i] >= min_score]
    if hits:
        return hits

    # Generic questions ("explain my report"): fall back to the start of the latest report
    latest = rows[0][2]
    return [(r[1], r[0]) for r in rows if r[2] == latest][:3]
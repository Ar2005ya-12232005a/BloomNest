import io
import re

from pypdf import PdfReader

MAX_PAGES = 30
MAX_CHARS = 60_000


def extract_text(data: bytes, filename: str) -> str:
    name = filename.lower()
    if name.endswith(".pdf"):
        if data[:4] != b"%PDF":
            raise ValueError("This file doesn't look like a valid PDF.")
        try:
            reader = PdfReader(io.BytesIO(data))
            if reader.is_encrypted:
                raise ValueError("This PDF is password protected.")
            text = "\n".join((p.extract_text() or "") for p in reader.pages[:MAX_PAGES])
        except ValueError:
            raise
        except Exception:
            raise ValueError("I couldn't read this PDF.")
    elif name.endswith(".txt"):
        text = data.decode("utf-8", errors="replace")
    else:
        raise ValueError("Please upload a PDF or a .txt file.")

    if len(text.strip()) < 50:
        raise ValueError("I couldn't find readable text. Scanned reports and photos aren't supported yet.")
    return text


def chunk_text(text: str, size: int = 900, overlap: int = 150) -> list[str]:
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{3,}", "\n\n", text).strip()[:MAX_CHARS]
    chunks, start = [], 0
    while start < len(text):
        end = min(start + size, len(text))
        if end < len(text):
            cut = text.rfind("\n", start + size // 2, end)
            if cut == -1:
                cut = text.rfind(". ", start + size // 2, end)
            if cut != -1:
                end = cut + 1
        piece = text[start:end].strip()
        if piece:
            chunks.append(piece)
        if end >= len(text):
            break
        start = max(end - overlap, start + 1)
    return chunks
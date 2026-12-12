"""RAG over config-syntax/security docs. Uses all-MiniLM-L6-v2 + FAISS when `pip install -r requirements-ml.txt`
is done (UNTESTED in the build sandbox; model download needs internet). Otherwise a keyword retriever."""
from pathlib import Path

BASE = [
    "Extended ACL syntax: ip access-list extended NAME, then 'permit tcp SRC WILDCARD DST WILDCARD eq PORT'.",
    "Use 'host A.B.C.D' for a single address and 'any' only when truly required.",
    "Never use 'permit ip any any'; it disables the access list's protection.",
    "Management protocols such as telnet (23) are insecure; prefer SSH (22).",
    "Wildcard masks are the inverse of subnet masks: /24 is 0.0.0.255.",
]


def _docs() -> list[str]:
    extra = Path(__file__).resolve().parents[1] / "data" / "processed" / "rag_docs.txt"  # optional: one doc per line
    return BASE + (extra.read_text(errors="replace").splitlines()[:2000] if extra.exists() else [])


_index = None


def _build():
    global _index
    if _index is None:
        try:
            import faiss, numpy as np
            from sentence_transformers import SentenceTransformer
            docs = _docs()
            enc = SentenceTransformer("all-MiniLM-L6-v2")
            vec = np.asarray(enc.encode(docs, normalize_embeddings=True), dtype="float32")
            idx = faiss.IndexFlatIP(vec.shape[1]); idx.add(vec)
            _index = (docs, enc, idx)
        except Exception:  # noqa: BLE001
            _index = False
    return _index


def retrieve(query: str, k: int = 3) -> list[str]:
    ix = _build()
    if ix:
        import numpy as np
        docs, enc, idx = ix
        _, hits = idx.search(np.asarray(enc.encode([query], normalize_embeddings=True), dtype="float32"), k)
        return [docs[i] for i in hits[0] if i >= 0]
    words = set(query.lower().split())
    return sorted(_docs(), key=lambda d: -len(words & set(d.lower().split())))[:k]


if __name__ == "__main__":
    print(retrieve("allow tcp port 445 acl"))

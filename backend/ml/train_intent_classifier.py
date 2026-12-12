"""TF-IDF + LogisticRegression intent classifier (also rejects out-of-scope). Saves model + metrics."""
import json
import joblib
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, confusion_matrix
from sklearn.model_selection import train_test_split
from sklearn.pipeline import make_pipeline
from backend.config import settings
from backend.ml.prepare_intents import OUT

LABELS = ["allow_traffic", "deny_traffic", "out_of_scope"]

if __name__ == "__main__":
    df = pd.read_csv(OUT)
    Xtr, Xte, ytr, yte = train_test_split(df.text, df.label, test_size=0.25, random_state=0, stratify=df.label)
    pipe = make_pipeline(TfidfVectorizer(ngram_range=(1, 2), lowercase=True), LogisticRegression(max_iter=1000, C=5))
    pipe.fit(Xtr, ytr)
    pred = pipe.predict(Xte)
    metrics = {"n_train": int(len(Xtr)), "n_test": int(len(Xte)), "labels": LABELS,
               "accuracy": round(float(accuracy_score(yte, pred)), 3),
               "confusion_matrix": confusion_matrix(yte, pred, labels=LABELS).tolist(),
               "sources": df.source.value_counts().to_dict(),
               "note": "Trained mostly on templated seed data unless dataset rows were added; accuracy on templates is optimistic."}
    settings.MODEL_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(pipe.fit(df.text, df.label), settings.MODEL_DIR / "intent_clf.joblib")
    (settings.ROOT / "backend/eval/results/classifier_metrics.json").write_text(json.dumps(metrics, indent=2))
    print(json.dumps(metrics, indent=2))

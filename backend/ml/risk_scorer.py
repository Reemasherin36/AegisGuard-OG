"""Config risk scorer. Rule-weighted baseline now; same interface for RandomForest/XGBoost.
TODO (step 5): train with GroupKFold on fault-injected data."""
import re
from backend.schemas.models import RiskResult

SENSITIVE = {22, 23, 3389, 5900}


def features(config_text: str) -> dict[str, float]:
    low = config_text.lower()
    aces = [l for l in low.splitlines() if l.strip().startswith(("permit", "deny"))]
    ports = {int(m) for m in re.findall(r"eq (\d+)", low)}
    return {
        "permit_any_any": float("permit ip any any" in low),
        "telnet_enabled": float("transport input telnet" in low),
        "sensitive_port": float(bool(ports & SENSITIVE)),
        "permit_from_any": float(any(l.strip().startswith("permit") and " any " in l for l in aces)),
        "unbounded_permit": float(any(l.strip().startswith("permit") and "eq" not in l for l in aces)),
        "acl_length_gt10": float(len(aces) > 10),
    }


WEIGHTS = {"permit_any_any": 0.9, "telnet_enabled": 0.8, "sensitive_port": 0.4,
           "permit_from_any": 0.45, "unbounded_permit": 0.5, "acl_length_gt10": 0.15}


def score(config_text: str) -> RiskResult:
    f = features(config_text)
    s = min(1.0, sum(WEIGHTS[k] * v for k, v in f.items()))
    level = "high" if s >= 0.7 else "medium" if s >= 0.4 else "low"
    top = {k: WEIGHTS[k] for k, v in f.items() if v}
    return RiskResult(score=round(s, 2), level=level, top_features=top)


if __name__ == "__main__":
    print(score(" permit tcp 10.20.0.0 0.0.0.255 host 10.30.0.10 eq 445"))
    print(score(" permit tcp any host 10.30.0.20 eq 22"))


_model = None


def _load():
    global _model
    if _model is None:
        import joblib
        from backend.config import settings
        f = settings.MODEL_DIR / "risk_rf.joblib"
        _model = joblib.load(f) if f.exists() else False
    return _model


def score_change(before: str, snippet: str) -> RiskResult:
    """Rule score on the snippet + ML score change (after - before) on the whole config.
    The ML delta cancels out risk that was already in the running config."""
    r = score(snippet)
    m = _load()
    if m:
        from backend.ml.risk_features import extract
        pb = float(m.predict_proba([extract(before)])[0][1])
        pa = float(m.predict_proba([extract(before.rstrip() + "\n" + snippet)])[0][1])
        r.ml_delta = round(max(0.0, pa - pb), 2)
        s = max(r.score, r.ml_delta)
        r.score = round(s, 2)
        r.level = "high" if s >= 0.7 else "medium" if s >= 0.4 else "low"
    return r

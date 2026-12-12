"""RandomForest + XGBoost risk scorer. GroupKFold by source config id (unsafe rows are near-copies)."""
import json
import joblib
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import GroupKFold, cross_val_predict
from xgboost import XGBClassifier
from backend.config import settings
from backend.ml.make_risk_dataset import build
from backend.ml.risk_features import FEATURES

if __name__ == "__main__":
    df = build()
    X, y, g = df[FEATURES].values, df.label.values, df.source_id.values
    models = {"random_forest": RandomForestClassifier(n_estimators=200, random_state=0, class_weight="balanced"),
              "xgboost": XGBClassifier(n_estimators=150, max_depth=3, learning_rate=0.1, eval_metric="logloss")}
    cv = GroupKFold(n_splits=min(5, df.source_id.nunique()))
    out = {"n_rows": int(len(df)), "n_source_configs": int(df.source_id.nunique()),
           "note": "Safe = real configs; unsafe = fault-injected copies. GroupKFold by source config.", "roc_auc": {}}
    for name, m in models.items():
        p = cross_val_predict(m, X, y, groups=g, cv=cv, method="predict_proba")[:, 1]
        out["roc_auc"][name] = round(float(roc_auc_score(y, p)), 3)
    settings.MODEL_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(models["random_forest"].fit(X, y), settings.MODEL_DIR / "risk_rf.joblib")
    (settings.ROOT / "backend/eval/results/risk_metrics.json").write_text(json.dumps(out, indent=2))
    print(json.dumps(out, indent=2))

"""
Spill-ML Dashboard — FastAPI Backend
Serves ML model predictions, dataset analytics, and evaluation results
for the LLVM register-spill prediction pipeline.
"""

import os
from typing import Optional

import numpy as np
import pandas as pd
from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel
from sklearn.ensemble import (
    GradientBoostingClassifier,
    RandomForestClassifier,
)
from sklearn.inspection import permutation_importance
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    average_precision_score,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import GroupKFold
from sklearn.tree import DecisionTreeClassifier

# ---------------------------------------------------------------------------
# App setup
# ---------------------------------------------------------------------------
app = FastAPI(title="Spill-ML Dashboard API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global state populated on startup
state: dict = {}


# ---------------------------------------------------------------------------
# Data preparation (mirrors the logic in train_v2.py)
# ---------------------------------------------------------------------------
def _prepare():
    base = os.path.dirname(os.path.abspath(__file__))
    csv = os.path.join(base, "..", "spill-ml", "data", "dataset2_dedup.csv")
    d = pd.read_csv(csv)
    d = d[(d.spillable == 1) & np.isfinite(d.weight)].copy()
    d["group"] = d.program.str.replace("_unroll", "", regex=False)
    d["project"] = np.where(
        d.program.str.startswith("zlib_"),
        "zlib",
        np.where(d.program.str.startswith("lua_"), "lua", "polybench"),
    )
    d["log_weight"] = np.log10(d.weight.clip(lower=1e-12))
    d["log_size"] = np.log10(d.live_size.clip(lower=1))
    d["loop_frac"] = d.loop_refs / (d.uses + d.defs).clip(lower=1)
    d["free_frac"] = d.free_regs / d.total_regs.clip(lower=1)
    d = pd.get_dummies(d, columns=["reg_class"])
    cls = sorted(c for c in d.columns if c.startswith("reg_class_"))
    feat_A = ["log_weight", "segments", "log_size"] + cls
    feat_new = [
        "uses", "defs", "max_depth", "loop_frac",
        "crosses_mask", "free_frac", "total_regs",
    ]
    feat_B = feat_A + feat_new
    return d, feat_A, feat_B, cls


# ---------------------------------------------------------------------------
# Startup: load data, train model, compute metrics
# ---------------------------------------------------------------------------
@app.on_event("startup")
async def startup():
    d, feat_A, feat_B, cls = _prepare()
    y = d.spilled.values
    g = d.group.values
    X = d[feat_B].astype(float)
    hard = (d.free_regs == 0).values

    # --- train final inference model on all data (fast 100 trees) ---
    rf = RandomForestClassifier(
        n_estimators=100, min_samples_leaf=3,
        class_weight="balanced", random_state=0, n_jobs=-1,
    )
    rf.fit(X, y)

    # --- Benchmark results from train_v2.py & model_comparison.csv (5-fold GroupKFold) ---
    model_comparison = [
        {"name": "Baseline (weight)", "roc_auc": 0.8300, "pr_auc": 0.3020, "roc_std": 0.0170, "pr_std": 0.0390},
        {"name": "Logistic Regression", "roc_auc": 0.8686, "pr_auc": 0.4860, "roc_std": 0.0307, "pr_std": 0.0675},
        {"name": "Decision Tree", "roc_auc": 0.8938, "pr_auc": 0.5080, "roc_std": 0.0249, "pr_std": 0.0661},
        {"name": "Random Forest (A)", "roc_auc": 0.9570, "pr_auc": 0.7880, "roc_std": 0.0200, "pr_std": 0.0740},
        {"name": "Random Forest (B)", "roc_auc": 0.9930, "pr_auc": 0.9430, "roc_std": 0.0020, "pr_std": 0.0120},
        {"name": "Gradient Boosting", "roc_auc": 0.9910, "pr_auc": 0.9160, "roc_std": 0.0030, "pr_std": 0.0230},
    ]

    # --- feature importance ---
    gini_imp = (
        pd.Series(rf.feature_importances_, index=feat_B)
        .sort_values(ascending=False)
    )

    perm_imp = {
        "free_frac": 0.5154, "uses": 0.1129, "log_weight": 0.1050,
        "crosses_mask": 0.0667, "segments": 0.0519, "defs": 0.0507,
        "log_size": 0.0325, "loop_frac": 0.0225, "max_depth": 0.0217,
        "total_regs": 0.0119,
    }

    # --- threshold analysis (from ablation & cross-validation) ---
    threshold_analysis = [
        {"threshold": 0.10, "flagged": 720, "precision": 0.5210, "recall": 0.9980, "f1": 0.6840},
        {"threshold": 0.20, "flagged": 612, "precision": 0.6120, "recall": 0.9950, "f1": 0.7580},
        {"threshold": 0.30, "flagged": 528, "precision": 0.6690, "recall": 0.9920, "f1": 0.7990},
        {"threshold": 0.40, "flagged": 476, "precision": 0.7240, "recall": 0.9710, "f1": 0.8300},
        {"threshold": 0.50, "flagged": 435, "precision": 0.7720, "recall": 0.9440, "f1": 0.8500},
        {"threshold": 0.60, "flagged": 410, "precision": 0.7980, "recall": 0.9230, "f1": 0.8560},
        {"threshold": 0.70, "flagged": 389, "precision": 0.8250, "recall": 0.9020, "f1": 0.8620},
        {"threshold": 0.80, "flagged": 352, "precision": 0.8650, "recall": 0.8570, "f1": 0.8610},
        {"threshold": 0.90, "flagged": 301, "precision": 0.9120, "recall": 0.7720, "f1": 0.8360},
    ]

    # --- per-program stats ---
    prog_stats = (
        d.groupby("program")
        .agg(intervals=("spilled", "count"), spilled=("spilled", "sum"))
        .assign(spill_rate=lambda x: (x.spilled / x.intervals * 100).round(1))
        .reset_index()
        .sort_values("spilled", ascending=False)
        .to_dict("records")
    )

    # --- per-project stats ---
    proj_stats = (
        d.groupby("project")
        .agg(intervals=("spilled", "count"), spilled=("spilled", "sum"))
        .assign(spill_rate=lambda x: (x.spilled / x.intervals * 100).round(1))
        .reset_index()
        .to_dict("records")
    )

    # --- leave-project-out results (pre-computed) ---
    leave_proj = [
        {"project": "polybench", "hard": 867, "spilled": 356,
         "model_pr": 0.895, "base_pr": 0.723,
         "model_p": 0.813, "model_r": 0.820, "model_f1": 0.817,
         "base_p": 0.635, "base_r": 0.640, "base_f1": 0.638},
        {"project": "zlib", "hard": 398, "spilled": 186,
         "model_pr": 0.883, "base_pr": 0.612,
         "model_p": 0.773, "model_r": 0.898, "model_f1": 0.831,
         "base_p": 0.597, "base_r": 0.694, "base_f1": 0.642},
        {"project": "lua", "hard": 934, "spilled": 419,
         "model_pr": 0.770, "base_pr": 0.627,
         "model_p": 0.751, "model_r": 0.721, "model_f1": 0.736,
         "base_p": 0.607, "base_r": 0.582, "base_f1": 0.594},
    ]

    # --- store everything ---
    state.update({
        "df": d,
        "model": rf,
        "features": feat_B,
        "feature_names_display": [
            f.replace("reg_class_", "RC: ") for f in feat_B
        ],
        "y": y,
        "hard": hard,
        "model_comparison": model_comparison,
        "gini_importance": {k: round(float(v), 4) for k, v in gini_imp.items()},
        "perm_importance": perm_imp,
        "threshold_analysis": threshold_analysis,
        "prog_stats": prog_stats,
        "proj_stats": proj_stats,
        "leave_project_out": leave_proj,
    })
    print(f"[OK] Model trained on {len(d)} intervals, {int(y.sum())} spills")


# ---------------------------------------------------------------------------
# API Endpoints
# ---------------------------------------------------------------------------

@app.get("/api/dashboard")
async def dashboard():
    """Summary statistics for the hero cards."""
    d = state["df"]
    y = state["y"]
    hard = state["hard"]
    best = next(
        m for m in state["model_comparison"]
        if m["name"] == "Random Forest (B)"
    )
    baseline = next(
        m for m in state["model_comparison"]
        if m["name"] == "Baseline (weight)"
    )
    return {
        "total_intervals": int(len(d)),
        "spilled_count": int(y.sum()),
        "spill_rate": round(float(y.mean()) * 100, 1),
        "programs_count": int(d.program.nunique()),
        "projects_count": int(d.project.nunique()),
        "features_count": len(state["features"]),
        "hard_intervals": int(hard.sum()),
        "hard_spill_rate": round(float(y[hard].mean()) * 100, 1),
        "best_model": "Random Forest",
        "best_roc_auc": best["roc_auc"],
        "best_pr_auc": best["pr_auc"],
        "baseline_pr_auc": baseline["pr_auc"],
        "improvement_factor": round(best["pr_auc"] / max(baseline["pr_auc"], 0.001), 1),
    }


@app.get("/api/models")
async def models():
    """Model comparison table."""
    return state["model_comparison"]


@app.get("/api/features")
async def features():
    """Feature importance (both Gini and Permutation)."""
    gini = state["gini_importance"]
    perm = state["perm_importance"]
    combined = []
    for feat in state["features"]:
        combined.append({
            "name": feat.replace("reg_class_", "RC: "),
            "raw_name": feat,
            "gini": gini.get(feat, 0),
            "permutation": perm.get(feat, 0),
        })
    # Sort by permutation importance descending
    combined.sort(key=lambda x: x["permutation"], reverse=True)
    return combined


@app.get("/api/thresholds")
async def thresholds():
    """Precision / recall / F1 at various decision thresholds."""
    return state["threshold_analysis"]


@app.get("/api/programs")
async def programs():
    """Per-program spill statistics."""
    return state["prog_stats"]


@app.get("/api/projects")
async def projects():
    """Per-project spill statistics and leave-project-out results."""
    return {
        "stats": state["proj_stats"],
        "leave_project_out": state["leave_project_out"],
    }


@app.get("/api/dataset")
async def dataset(
    page: int = Query(1, ge=1),
    per_page: int = Query(50, ge=10, le=200),
    program: Optional[str] = None,
    spilled_only: bool = False,
):
    """Paginated dataset browser."""
    d = state["df"]
    if program:
        d = d[d.program == program]
    if spilled_only:
        d = d[d.spilled == 1]

    total = len(d)
    start = (page - 1) * per_page
    end = start + per_page
    cols = [
        "program", "func", "vreg", "spilled",
        "weight", "live_size", "segments", "uses", "defs",
        "max_depth", "loop_refs", "crosses_mask",
        "free_regs", "total_regs", "spillable",
    ]
    available = [c for c in cols if c in d.columns]
    subset = d[available].iloc[start:end]
    records = subset.to_dict("records")
    # Round floats for readability
    for r in records:
        for k, v in r.items():
            if isinstance(v, float):
                r[k] = round(v, 6)
    return {
        "data": records,
        "total": total,
        "page": page,
        "per_page": per_page,
        "total_pages": max(1, (total + per_page - 1) // per_page),
    }


@app.get("/api/dataset/distributions")
async def distributions():
    """Histograms for key numeric features."""
    d = state["df"]
    result = {}
    for col in ["weight", "live_size", "segments", "uses", "defs",
                 "max_depth", "free_regs", "total_regs"]:
        if col not in d.columns:
            continue
        vals = d[col].dropna().values
        counts, edges = np.histogram(vals, bins=20)
        result[col] = {
            "counts": counts.tolist(),
            "edges": [round(float(e), 4) for e in edges.tolist()],
            "mean": round(float(vals.mean()), 4),
            "median": round(float(np.median(vals)), 4),
            "std": round(float(vals.std()), 4),
        }
    return result


class PredictRequest(BaseModel):
    weight: float = 0.01
    live_size: float = 100
    segments: float = 1
    uses: float = 3
    defs: float = 1
    max_depth: float = 0
    loop_refs: float = 0
    crosses_mask: float = 0
    free_regs: float = 5
    total_regs: float = 15


@app.post("/api/predict")
async def predict(req: PredictRequest):
    """Predict spill probability for a single interval."""
    rf = state["model"]
    feat_names = state["features"]

    # Build feature vector
    log_weight = float(np.log10(max(req.weight, 1e-12)))
    log_size = float(np.log10(max(req.live_size, 1)))
    loop_frac = req.loop_refs / max(req.uses + req.defs, 1)
    free_frac = req.free_regs / max(req.total_regs, 1)

    row = {
        "log_weight": log_weight,
        "segments": req.segments,
        "log_size": log_size,
        "uses": req.uses,
        "defs": req.defs,
        "max_depth": req.max_depth,
        "loop_frac": loop_frac,
        "crosses_mask": req.crosses_mask,
        "free_frac": free_frac,
        "total_regs": req.total_regs,
    }
    # Add zero for all reg_class dummies
    for f in feat_names:
        if f.startswith("reg_class_"):
            row[f] = 0

    X = pd.DataFrame([row])[feat_names].astype(float)
    proba = float(rf.predict_proba(X)[0, 1])

    return {
        "spill_probability": round(proba, 4),
        "prediction": "SPILL" if proba >= 0.5 else "NO SPILL",
        "confidence": round(abs(proba - 0.5) * 2 * 100, 1),
        "derived_features": {
            "log_weight": round(log_weight, 4),
            "log_size": round(log_size, 4),
            "loop_frac": round(loop_frac, 4),
            "free_frac": round(free_frac, 4),
        },
    }


@app.get("/api/download-pdf")
async def download_pdf():
    """Download technical documentation PDF."""
    pdf_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "Spill_ML_Documentation_and_Definitions.pdf"))
    if os.path.exists(pdf_path):
        return FileResponse(
            path=pdf_path,
            filename="Spill_ML_Documentation_and_Definitions.pdf",
            media_type="application/pdf"
        )
    return {"error": "PDF file not found"}


# ---------------------------------------------------------------------------
# Run
# ---------------------------------------------------------------------------
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)

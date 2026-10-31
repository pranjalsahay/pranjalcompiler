# Spill-ML Full-Stack Dashboard

A full-stack web application with a **React + Tailwind CSS** frontend and **FastAPI** backend that interfaces with the **LLVM register-spill machine learning model** in `spill-ml`.

---

## 🚀 Quick Start

### Option 1: One-Click Launch (Windows)
Double-click `start.bat` in the root folder (`c:\Users\suraj\pranjal\start.bat`). It will launch both backend and frontend servers automatically in separate terminal windows.

### Option 2: Manual Start

#### 1. Backend (FastAPI)
```powershell
cd c:\Users\suraj\pranjal\backend
.\venv\Scripts\activate
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```
- API is available at: [http://localhost:8000](http://localhost:8000)
- Interactive API Docs: [http://localhost:8000/docs](http://localhost:8000/docs)

#### 2. Frontend (React + Tailwind CSS)
```powershell
cd c:\Users\suraj\pranjal\frontend
npm run dev
```
- Web Application is available at: [http://localhost:5173](http://localhost:5173)

---

## 📊 Application Features

1. **Dashboard (`/`)**:
   - High-level metric cards: Total intervals (18,628), spill rate (5.2%), best PR-AUC (0.890 / 0.943), 8.0x improvement over baseline.
   - 5-Fold cross-validation bar chart comparing Baseline, LogReg, Decision Tree, Random Forest, and Gradient Boosting.
   - Spill distribution chart and Leave-One-Project-Out generalization table across PolyBench, Zlib, and Lua.

2. **Model Comparison (`/models`)**:
   - Detailed performance table with ROC-AUC and PR-AUC scores ± std error.
   - Interactive bar chart highlighting the winning Random Forest model.

3. **Feature Importance (`/features`)**:
   - Interactive toggle between **Permutation Importance** (drop in PR-AUC) and **Gini Impurity**.
   - Identifies top predictors like `free_frac` (ratio of free registers) and `uses`.

4. **Threshold Analysis (`/thresholds`)**:
   - Sensitivity analysis for classification thresholds (0.1 to 0.95).
   - Precision-Recall-F1 curve showing optimal operating point.

5. **Live Spill Predictor (`/predict`)**:
   - Interactive sliders and number inputs for register interval features (`weight`, `live_size`, `segments`, `uses`, `defs`, `max_depth`, `loop_refs`, `crosses_mask`, `free_regs`, `total_regs`).
   - Real-time ML inference showing spill prediction, probability gauge, confidence score, and derived features.

6. **Dataset Explorer (`/data`)**:
   - Paginated browser over all intervals with filtering by program and spilled-only intervals.
   - Summary cards displaying per-program spill rates.

## Project Documentation

📄 [Video Link](https://drive.google.com/file/d/1B-080gCCUN6MqNyu8sr--2JTNWC12aQa/view?usp=drivesdk)

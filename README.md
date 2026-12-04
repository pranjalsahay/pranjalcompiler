# ML-Guided Spill Prediction for LLVM Register Allocation

Compiler Design project, Team 8 (VIT Vellore): Mohammed Affan (24BAI0014), Vishrut Sai K (24BCE0156), Harshita Manocha (24BCI0053), Pranjal Sahay (24BKT0082).

A CPU has only a few registers, so a compiler must decide which variables to keep in memory instead ("spill"). LLVM's Greedy register allocator decides this with a hand-written score, the spill weight. We instrumented LLVM 19.1.7 to record its decisions on 74 C programs (18,628 variables, 961 spilled), trained a random forest to predict them, compiled a small decision tree back into the allocator, and tested acting on its predictions.

## Table of Contents

1. [Repository Contents](#repository-contents)
2. [System Requirements](#system-requirements)
3. [Web Dashboard](#1-web-dashboard)
4. [Reproduce the ML Results](#2-reproduce-the-ml-results-no-llvm-needed)
5. [Live Demo](#3-live-demo-the-model-inside-llvm-linux-or-wsl)
6. [Rebuild LLVM and Dataset](#4-rebuild-llvm-and-the-dataset-optional)
7. [Documentation and Video](#documentation-and-video)
   
| Result | Value |
| --- | --- |
| Random forest, PR-AUC on programs never seen in training (50 rounds) | **0.855 ± 0.036** |
| LLVM spill weight, same test | 0.110 |
| Decision tree inside LLVM, agreement with the Python model | 16,967 of 16,967 variables |
| Spilling early when the tree is ≥ 95% sure: reload instructions | 1,205 → 2,813 (worse code) |

Full numbers, methods and limits are in `spill-ml/README.md` and the manuscript.

---

## Repository contents

| Path | What it is |
| --- | --- |
| `ML_Guided_Spill_Prediction_for_LLVM_Register_Allocation__7_ (1).zip` | Manuscript LaTeX source (open in Overleaf) |
| `spill-ml/patches/` | LLVM patches: `spill_dump.patch` (logging), `spill_predict.patch` (model inside the allocator) |
| `spill-ml/patches/spill_tree.inc`, `spill_tree.json` | Trained decision tree (C++ and JSON), the model compiled into LLVM |
| `spill-ml/data/` | Datasets (CSV), produced by the patched LLVM |
| `spill-ml/scripts/` | Preprocessing, training and evaluation scripts |
| `spill-ml/results/` | Experimental results and evaluation metrics |
| `spill-ml/demo/` | Live demo: `run_demo.py`, prebuilt `llc.xz` (Linux x86-64), sample IR files |
| `backend/` | FastAPI server for the dashboard (port 8000) |
| `frontend/` | React + Tailwind dashboard (port 5173) |
| `setup.bat`, `start.bat` | Windows setup and launch for the dashboard |
| `Spill_ML_Documentation_and_Definitions.pdf` | Short technical documentation |

## System requirements

- Windows 10/11, Linux or macOS, 64-bit
- Python 3.11 or 3.12 (the backend pins numpy 1.26.4, which has no Windows build for Python 3.13)
- Node.js 18 or newer (for the dashboard)
- For the live LLVM demo: Linux x86-64 or WSL with Ubuntu 24.04 (`wsl --install -d Ubuntu-24.04` on Windows)
- About 1 GB free disk space (about 2 GB more only if you rebuild LLVM)

---

## 1. Web dashboard

### Windows

```bat
setup.bat      :: first time only: creates backend\venv, installs Python and Node packages
start.bat      :: starts the backend and the frontend
```

### Manual (any OS)

```bash
# backend
cd backend
python -m venv venv
# Windows: venv\Scripts\activate      Linux/macOS: source venv/bin/activate
pip install -r requirements.txt
python -m uvicorn main:app --host 127.0.0.1 --port 8000

# frontend (second terminal)
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. API documentation is at http://localhost:8000/docs.

**Configuration:** the backend runs on port 8000 and reads `spill-ml/data/dataset2_dedup.csv`. The frontend runs on port 5173 and forwards `/api` requests to port 8000 (`frontend/vite.config.js`).

**Pages:** Dashboard, Models, Features, Thresholds, Predict (enter a variable's features and get a spill probability) and Dataset (browse all variables).

## 2. Reproduce the ML results (no LLVM needed)

```bash
cd spill-ml
python -m venv venv
# Windows: venv\Scripts\activate      Linux/macOS: source venv/bin/activate
pip install -r requirements.txt
python scripts/single_model_eval.py   # main result, about 4 minutes
python scripts/first_eval.py          # gate design, under a minute
python scripts/robustness.py          # repeated runs and model comparison, a few minutes
python scripts/export_tree.py         # retrains the decision tree and regenerates spill_tree.inc
```

Each script writes its output to `spill-ml/results/`. Use a separate environment from the backend: the two pin different library versions.

## 3. Live demo: the model inside LLVM (Linux or WSL)

```bash
cd spill-ml
xz -dc demo/llc.xz > ~/llc && chmod +x ~/llc
LLC=~/llc python3 demo/run_demo.py                     # zlib inflate
LLC=~/llc python3 demo/run_demo.py demo/ir/gemm.ll     # also lu.ll, lua_lvm.ll
```

It needs only Python 3, with no extra packages. It shows the tree's spill probability for each variable next to LLVM's real decision, then the effect of `SPILL_EARLY=0.95`. On Windows, run it from WSL and keep `llc` in the Linux home folder (`~/llc`), not on the C: drive.

`llc` switches (environment variables):

| Variable | Effect |
| --- | --- |
| `SPILL_DUMP=1` | Print the features of every variable the allocator examines (`SPILLDATA,F`) and every spill (`SPILLDATA,S`) |
| `SPILL_PREDICT=1` | Print the tree's spill probability (`SPILLDATA,P`) |
| `SPILL_EARLY=p` | Spill a first-round variable at once when the tree's probability is at least `p` |

With none of them set, the patched `llc` allocates exactly like stock LLVM.

## 4. Rebuild LLVM and the dataset (optional)

```bash
git clone --depth 1 --branch llvmorg-19.1.7 https://github.com/llvm/llvm-project
cd llvm-project
git apply <path>/spill-ml/patches/spill_dump.patch
git apply <path>/spill-ml/patches/spill_predict.patch
cmake -S llvm -B build -G Ninja -DCMAKE_BUILD_TYPE=Release -DLLVM_TARGETS_TO_BUILD=X86 \
      -DLLVM_ENABLE_ASSERTIONS=ON -DLLVM_INCLUDE_TESTS=OFF \
      -DLLVM_INCLUDE_BENCHMARKS=OFF -DLLVM_INCLUDE_EXAMPLES=OFF
ninja -C build llc        # about 1 hour on 2 cores
```

Then compile PolyBench/C 4.2.1, zlib and Lua with `clang -O2 -S -emit-llvm` into `spill-ml/data/ir/`, and run `parse_features.py`, `dedupe_v2.py` and `parse_first.py` with `LLC` pointing at `build/bin/llc`. The steps are in `spill-ml/README.md`.

---

## Documentation and video

- Manuscript: LaTeX source in the zip above
- Demo video: [Google Drive](https://drive.google.com/file/d/1B-080gCCUN6MqNyu8sr--2JTNWC12aQa/view?usp=drivesdk)

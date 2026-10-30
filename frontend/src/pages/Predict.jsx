import { useState } from "react";
import { postPredict } from "../api";
import { BrainCircuit, AlertTriangle, CheckCircle2 } from "lucide-react";

const FIELDS = [
  { key: "weight", label: "Spill Weight", min: 0, max: 100, step: 0.001, default: 0.01 },
  { key: "live_size", label: "Live Range Size", min: 1, max: 50000, step: 1, default: 100 },
  { key: "segments", label: "Segments", min: 1, max: 100, step: 1, default: 1 },
  { key: "uses", label: "Uses", min: 0, max: 50, step: 1, default: 3 },
  { key: "defs", label: "Defs", min: 0, max: 20, step: 1, default: 1 },
  { key: "max_depth", label: "Max Loop Depth", min: 0, max: 10, step: 1, default: 0 },
  { key: "loop_refs", label: "Loop References", min: 0, max: 50, step: 1, default: 0 },
  { key: "crosses_mask", label: "Crosses Call", min: 0, max: 1, step: 1, default: 0 },
  { key: "free_regs", label: "Free Registers", min: 0, max: 15, step: 1, default: 5 },
  { key: "total_regs", label: "Total Registers", min: 1, max: 32, step: 1, default: 15 },
];

export default function Predict() {
  const [form, setForm] = useState(
    Object.fromEntries(FIELDS.map((f) => [f.key, f.default]))
  );
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await postPredict(form);
      setResult(res);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  const update = (key, val) =>
    setForm((prev) => ({ ...prev, [key]: parseFloat(val) }));

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-slate-800">
          <BrainCircuit className="mb-1 mr-2 inline" size={24} />
          Predict Register Spill
        </h2>
        <p className="mt-1 text-slate-500">
          Enter the features of a live interval to predict whether it will be
          spilled by the greedy register allocator.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-white p-6 shadow-md"
        >
          <h3 className="mb-6 text-lg font-semibold text-slate-700">
            Interval Features
          </h3>
          <div className="grid gap-5 sm:grid-cols-2">
            {FIELDS.map((f) => (
              <div key={f.key}>
                <label className="mb-1 block text-sm font-medium text-slate-600">
                  {f.label}
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={f.min}
                    max={f.max}
                    step={f.step}
                    value={form[f.key]}
                    onChange={(e) => update(f.key, e.target.value)}
                    className="h-2 flex-1 cursor-pointer appearance-none rounded-lg bg-slate-200 accent-indigo-600"
                  />
                  <input
                    type="number"
                    min={f.min}
                    max={f.max}
                    step={f.step}
                    value={form[f.key]}
                    onChange={(e) => update(f.key, e.target.value)}
                    className="w-20 rounded-lg border border-slate-300 px-2 py-1.5 text-center text-sm font-mono focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                  />
                </div>
              </div>
            ))}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-6 w-full rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-500 px-6 py-3 text-sm font-semibold text-white shadow-lg transition-all hover:shadow-xl hover:brightness-110 disabled:opacity-50"
          >
            {loading ? "Predicting..." : "🔮 Predict Spill Probability"}
          </button>
        </form>

        {/* Result */}
        <div className="space-y-6">
          {result ? (
            <>
              {/* Probability gauge */}
              <div
                className={`rounded-2xl p-8 shadow-md ${
                  result.prediction === "SPILL"
                    ? "bg-gradient-to-br from-rose-50 to-rose-100 border border-rose-200"
                    : "bg-gradient-to-br from-emerald-50 to-emerald-100 border border-emerald-200"
                }`}
              >
                <div className="flex items-center gap-4">
                  {result.prediction === "SPILL" ? (
                    <AlertTriangle size={48} className="text-rose-500" />
                  ) : (
                    <CheckCircle2 size={48} className="text-emerald-500" />
                  )}
                  <div>
                    <p className="text-sm font-medium text-slate-500">
                      Prediction
                    </p>
                    <p
                      className={`text-3xl font-bold ${
                        result.prediction === "SPILL"
                          ? "text-rose-600"
                          : "text-emerald-600"
                      }`}
                    >
                      {result.prediction}
                    </p>
                  </div>
                </div>

                {/* Probability bar */}
                <div className="mt-6">
                  <div className="flex justify-between text-sm text-slate-500">
                    <span>No Spill</span>
                    <span className="font-bold">
                      {(result.spill_probability * 100).toFixed(1)}%
                    </span>
                    <span>Spill</span>
                  </div>
                  <div className="mt-2 h-4 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${
                        result.spill_probability > 0.5
                          ? "bg-gradient-to-r from-amber-400 to-rose-500"
                          : "bg-gradient-to-r from-emerald-400 to-cyan-500"
                      }`}
                      style={{ width: `${result.spill_probability * 100}%` }}
                    />
                  </div>
                </div>

                <div className="mt-4 flex gap-6 text-sm">
                  <div>
                    <span className="text-slate-500">Confidence: </span>
                    <span className="font-bold">{result.confidence}%</span>
                  </div>
                </div>
              </div>

              {/* Derived features */}
              <div className="rounded-2xl bg-white p-6 shadow-md">
                <h3 className="mb-4 text-lg font-semibold text-slate-700">
                  Derived Features
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  {Object.entries(result.derived_features).map(([k, v]) => (
                    <div
                      key={k}
                      className="rounded-xl border border-slate-200 p-3"
                    >
                      <p className="text-xs text-slate-400">{k}</p>
                      <p className="mt-1 font-mono text-lg font-bold text-indigo-700">
                        {v}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="flex h-64 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 text-slate-400">
              <BrainCircuit size={48} className="mb-4 opacity-30" />
              <p className="text-lg font-medium">Awaiting prediction</p>
              <p className="mt-1 text-sm">
                Adjust features and click predict to see the result
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

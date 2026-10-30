import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ErrorBar,
} from "recharts";
import { getModels } from "../api";

export default function Models() {
  const [models, setModels] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadData = () => {
    setLoading(true);
    setError(null);
    getModels()
      .then((data) => {
        setModels(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load models:", err);
        setError("Unable to load model data from backend.");
        setLoading(false);
      });
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-64 flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
        <p className="font-semibold text-rose-700">{error}</p>
        <button
          onClick={loadData}
          className="mt-4 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow hover:bg-indigo-700"
        >
          Retry
        </button>
      </div>
    );
  }

  const chartData = models.map((m) => ({
    name: m.name
      .replace("Baseline (weight)", "Baseline")
      .replace("Random Forest (A)", "RF (old)")
      .replace("Random Forest (B)", "RF (new)")
      .replace("Gradient Boosting", "GBT")
      .replace("Logistic Regression", "LogReg")
      .replace("Decision Tree", "DTree"),
    "ROC-AUC": m.roc_auc,
    "PR-AUC": m.pr_auc,
    roc_std: m.roc_std,
    pr_std: m.pr_std,
  }));

  const best = models.reduce((a, b) => (a.pr_auc > b.pr_auc ? a : b));

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-slate-800">Model Comparison</h2>
        <p className="mt-1 text-slate-500">
          5-fold GroupKFold cross-validation results (grouped by program)
        </p>
      </div>

      {/* Chart */}
      <div className="rounded-2xl bg-white p-6 shadow-md">
        <ResponsiveContainer width="100%" height={400}>
          <BarChart data={chartData} barGap={6}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
            <YAxis domain={[0, 1]} tick={{ fontSize: 12 }} />
            <Tooltip
              contentStyle={{
                borderRadius: "0.75rem",
                border: "none",
                boxShadow: "0 4px 24px rgba(0,0,0,0.1)",
              }}
              formatter={(val, name) => [val.toFixed(4), name]}
            />
            <Legend />
            <Bar dataKey="ROC-AUC" fill="#6366f1" radius={[8, 8, 0, 0]} />
            <Bar dataKey="PR-AUC" fill="#10b981" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-white p-6 shadow-md">
        <h3 className="mb-4 text-lg font-semibold text-slate-700">
          Detailed Results
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b-2 border-slate-200 text-slate-500">
                <th className="px-4 py-3 font-medium">Model</th>
                <th className="px-4 py-3 font-medium text-right">ROC-AUC</th>
                <th className="px-4 py-3 font-medium text-right">± Std</th>
                <th className="px-4 py-3 font-medium text-right">PR-AUC</th>
                <th className="px-4 py-3 font-medium text-right">± Std</th>
                <th className="px-4 py-3 font-medium text-center">Rank</th>
              </tr>
            </thead>
            <tbody>
              {[...models]
                .sort((a, b) => b.pr_auc - a.pr_auc)
                .map((m, i) => (
                  <tr
                    key={m.name}
                    className={`border-b border-slate-100 transition-colors hover:bg-slate-50 ${
                      m.name === best.name ? "bg-emerald-50" : ""
                    }`}
                  >
                    <td className="px-4 py-3 font-semibold">
                      {m.name}
                      {m.name === best.name && (
                        <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">
                          Best
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right font-mono">
                      {m.roc_auc.toFixed(4)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-400">
                      {m.roc_std.toFixed(4)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-indigo-700">
                      {m.pr_auc.toFixed(4)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-slate-400">
                      {m.pr_std.toFixed(4)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white ${
                          i === 0
                            ? "bg-amber-500"
                            : i === 1
                            ? "bg-slate-400"
                            : i === 2
                            ? "bg-amber-700"
                            : "bg-slate-300"
                        }`}
                      >
                        {i + 1}
                      </span>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Insight card */}
      <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-6">
        <h3 className="font-semibold text-indigo-800">💡 Key Insights</h3>
        <ul className="mt-3 space-y-2 text-sm text-indigo-700">
          <li>
            • <strong>Random Forest (B)</strong> with expanded features achieves
            the highest PR-AUC, a{" "}
            {((best.pr_auc / models[0]?.pr_auc - 1) * 100).toFixed(0)}%
            improvement over the weight-only baseline.
          </li>
          <li>
            • Adding new features (uses, defs, max_depth, loop_frac,
            crosses_mask, free_frac, total_regs) boosts PR-AUC by ~15.5
            percentage points over old features.
          </li>
          <li>
            • Gradient Boosting performs comparably to RF but with slightly
            lower PR-AUC and higher variance.
          </li>
        </ul>
      </div>
    </div>
  );
}

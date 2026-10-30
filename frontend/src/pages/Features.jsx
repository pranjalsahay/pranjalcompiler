import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { getFeatures } from "../api";

const GRADIENT_COLORS = [
  "#4f46e5", "#5b52f0", "#6762f5", "#7371f7", "#8180f9",
  "#8e8ffb", "#9b9efc", "#a8adfd", "#b5bcfe", "#c2cbfe",
  "#cfdafe", "#dce9ff",
];

export default function Features() {
  const [features, setFeatures] = useState([]);
  const [mode, setMode] = useState("permutation");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadData = () => {
    setLoading(true);
    setError(null);
    getFeatures()
      .then((data) => {
        setFeatures(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load features:", err);
        setError("Unable to load feature importance data.");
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

  const sorted = [...features]
    .sort((a, b) => a[mode] - b[mode])
    .filter((f) => f[mode] > 0.001)
    .slice(-15);

  const maxVal = Math.max(...sorted.map((f) => f[mode]));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">
            Feature Importance
          </h2>
          <p className="mt-1 text-slate-500">
            {mode === "permutation"
              ? "Drop in PR-AUC when feature is shuffled (permutation importance)"
              : "Gini impurity-based importance from the Random Forest"}
          </p>
        </div>
        <div className="flex rounded-xl bg-white p-1 shadow-md">
          <button
            onClick={() => setMode("permutation")}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-all ${
              mode === "permutation"
                ? "bg-indigo-600 text-white shadow"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            Permutation
          </button>
          <button
            onClick={() => setMode("gini")}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-all ${
              mode === "gini"
                ? "bg-indigo-600 text-white shadow"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            Gini
          </button>
        </div>
      </div>

      {/* Horizontal Bar Chart */}
      <div className="rounded-2xl bg-white p-6 shadow-md">
        <ResponsiveContainer width="100%" height={Math.max(400, sorted.length * 40)}>
          <BarChart data={sorted} layout="vertical" margin={{ left: 120 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
            <XAxis
              type="number"
              tick={{ fontSize: 12 }}
              label={{
                value: mode === "permutation" ? "Drop in PR-AUC" : "Gini Importance",
                position: "bottom",
                offset: -5,
                style: { fontSize: 12, fill: "#64748b" },
              }}
            />
            <YAxis
              type="category"
              dataKey="name"
              tick={{ fontSize: 13, fontWeight: 500 }}
              width={110}
            />
            <Tooltip
              contentStyle={{
                borderRadius: "0.75rem",
                border: "none",
                boxShadow: "0 4px 24px rgba(0,0,0,0.1)",
              }}
              formatter={(val) => [val.toFixed(4), mode === "permutation" ? "PR-AUC Drop" : "Gini"]}
            />
            <Bar dataKey={mode} radius={[0, 8, 8, 0]} maxBarSize={32}>
              {sorted.map((entry, i) => (
                <Cell
                  key={entry.name}
                  fill={GRADIENT_COLORS[Math.min(Math.floor((entry[mode] / maxVal) * (GRADIENT_COLORS.length - 1)), GRADIENT_COLORS.length - 1)]}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Feature Descriptions */}
      <div className="rounded-2xl bg-white p-6 shadow-md">
        <h3 className="mb-4 text-lg font-semibold text-slate-700">
          Feature Descriptions
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { name: "free_frac", desc: "Ratio of free to total registers — most predictive feature" },
            { name: "uses", desc: "Number of use operands referencing this interval" },
            { name: "log_weight", desc: "Log₁₀ of spill weight assigned by the allocator" },
            { name: "crosses_mask", desc: "Whether the interval crosses a call instruction" },
            { name: "segments", desc: "Number of segments in the live range" },
            { name: "defs", desc: "Number of def operands for this interval" },
            { name: "log_size", desc: "Log₁₀ of the live range size in instructions" },
            { name: "loop_frac", desc: "Fraction of references inside loops" },
            { name: "max_depth", desc: "Maximum loop nesting depth" },
            { name: "total_regs", desc: "Total physical registers in the class" },
          ].map((f) => (
            <div
              key={f.name}
              className="rounded-xl border border-slate-200 p-4 transition-all hover:border-indigo-300 hover:shadow-md"
            >
              <p className="font-mono text-sm font-semibold text-indigo-700">
                {f.name}
              </p>
              <p className="mt-1 text-xs text-slate-500">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

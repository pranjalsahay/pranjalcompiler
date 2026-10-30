import { useEffect, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ReferenceLine,
} from "recharts";
import { getThresholds } from "../api";

export default function Thresholds() {
  const [data, setData] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadData = () => {
    setLoading(true);
    setError(null);
    getThresholds()
      .then((res) => {
        setData(res);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load thresholds:", err);
        setError("Unable to load threshold data.");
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

  const bestF1 = data.reduce((a, b) => (a.f1 > b.f1 ? a : b));

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-slate-800">
          Decision Threshold Analysis
        </h2>
        <p className="mt-1 text-slate-500">
          Precision, recall, and F1-score at various classification thresholds
          (pooled out-of-fold predictions)
        </p>
      </div>

      {/* Best threshold card */}
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
        <div className="flex flex-wrap items-center gap-6">
          <div>
            <p className="text-sm font-medium text-emerald-600">
              Optimal Threshold
            </p>
            <p className="mt-1 text-3xl font-bold text-emerald-700">
              {bestF1.threshold}
            </p>
          </div>
          <div className="h-12 w-px bg-emerald-200" />
          <div>
            <p className="text-sm text-emerald-600">F1 Score</p>
            <p className="text-2xl font-bold text-emerald-700">
              {bestF1.f1.toFixed(3)}
            </p>
          </div>
          <div className="h-12 w-px bg-emerald-200" />
          <div>
            <p className="text-sm text-emerald-600">Precision</p>
            <p className="text-2xl font-bold text-emerald-700">
              {bestF1.precision.toFixed(3)}
            </p>
          </div>
          <div className="h-12 w-px bg-emerald-200" />
          <div>
            <p className="text-sm text-emerald-600">Recall</p>
            <p className="text-2xl font-bold text-emerald-700">
              {bestF1.recall.toFixed(3)}
            </p>
          </div>
          <div className="h-12 w-px bg-emerald-200" />
          <div>
            <p className="text-sm text-emerald-600">Flagged</p>
            <p className="text-2xl font-bold text-emerald-700">
              {bestF1.flagged}
            </p>
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="rounded-2xl bg-white p-6 shadow-md">
        <ResponsiveContainer width="100%" height={420}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis
              dataKey="threshold"
              tick={{ fontSize: 12 }}
              label={{
                value: "Decision Threshold",
                position: "bottom",
                offset: -5,
                style: { fontSize: 12, fill: "#64748b" },
              }}
            />
            <YAxis domain={[0, 1]} tick={{ fontSize: 12 }} />
            <Tooltip
              contentStyle={{
                borderRadius: "0.75rem",
                border: "none",
                boxShadow: "0 4px 24px rgba(0,0,0,0.1)",
              }}
              formatter={(val) => val.toFixed(4)}
            />
            <Legend />
            <ReferenceLine
              x={bestF1.threshold}
              stroke="#10b981"
              strokeDasharray="5 5"
              label={{
                value: `Best F1 @ ${bestF1.threshold}`,
                position: "top",
                style: { fontSize: 11, fill: "#10b981" },
              }}
            />
            <Line
              type="monotone"
              dataKey="precision"
              stroke="#6366f1"
              strokeWidth={3}
              dot={{ r: 3 }}
              name="Precision"
            />
            <Line
              type="monotone"
              dataKey="recall"
              stroke="#f59e0b"
              strokeWidth={3}
              dot={{ r: 3 }}
              name="Recall"
            />
            <Line
              type="monotone"
              dataKey="f1"
              stroke="#10b981"
              strokeWidth={3}
              dot={{ r: 4 }}
              name="F1 Score"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-white p-6 shadow-md">
        <h3 className="mb-4 text-lg font-semibold text-slate-700">
          Threshold Details
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b-2 border-slate-200 text-slate-500">
                <th className="px-4 py-3 font-medium">Threshold</th>
                <th className="px-4 py-3 font-medium text-right">Flagged</th>
                <th className="px-4 py-3 font-medium text-right">Precision</th>
                <th className="px-4 py-3 font-medium text-right">Recall</th>
                <th className="px-4 py-3 font-medium text-right">F1 Score</th>
              </tr>
            </thead>
            <tbody>
              {data.map((row) => (
                <tr
                  key={row.threshold}
                  className={`border-b border-slate-100 transition-colors hover:bg-slate-50 ${
                    row.threshold === bestF1.threshold ? "bg-emerald-50 font-semibold" : ""
                  }`}
                >
                  <td className="px-4 py-3 font-mono">{row.threshold}</td>
                  <td className="px-4 py-3 text-right">{row.flagged}</td>
                  <td className="px-4 py-3 text-right font-mono">
                    {row.precision.toFixed(4)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono">
                    {row.recall.toFixed(4)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold text-indigo-700">
                    {row.f1.toFixed(4)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

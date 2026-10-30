import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import {
  Activity,
  Target,
  Layers,
  TrendingUp,
  Cpu,
  Zap,
  Award,
  BarChart3,
} from "lucide-react";
import { getDashboard, getModels, getProjects } from "../api";

function MetricCard({ icon: Icon, label, value, sub, color, gradient }) {
  return (
    <div className="group relative overflow-hidden rounded-2xl bg-white p-6 shadow-md transition-all duration-300 hover:shadow-xl hover:-translate-y-1">
      <div
        className={`absolute right-0 top-0 h-24 w-24 -translate-y-4 translate-x-4 rounded-full opacity-10 ${gradient}`}
      />
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className={`mt-2 text-3xl font-bold ${color}`}>{value}</p>
          {sub && <p className="mt-1 text-xs text-slate-400">{sub}</p>}
        </div>
        <div
          className={`flex h-12 w-12 items-center justify-center rounded-xl ${gradient} text-white shadow-lg`}
        >
          <Icon size={22} />
        </div>
      </div>
    </div>
  );
}

const COLORS = ["#6366f1", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4"];

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [models, setModels] = useState([]);
  const [projects, setProjects] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadData = () => {
    setLoading(true);
    setError(null);
    Promise.all([getDashboard(), getModels(), getProjects()])
      .then(([dash, mod, proj]) => {
        setData(dash);
        setModels(mod);
        setProjects(proj);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load dashboard data:", err);
        setError("Unable to connect to the FastAPI backend. Please check that the server is running on port 8000.");
        setLoading(false);
      });
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent" />
        <p className="text-sm text-slate-500">Loading Spill-ML Dashboard...</p>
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
          Retry Connection
        </button>
      </div>
    );
  }

  if (!data) return null;

  const pieData = [
    { name: "Spilled", value: data.spilled_count },
    { name: "Not Spilled", value: data.total_intervals - data.spilled_count },
  ];

  const barData = models
    .filter((m) => m.name !== "Random Forest (A)")
    .map((m) => ({
      name: m.name.replace("Baseline (weight)", "Baseline").replace("Random Forest (B)", "Random Forest"),
      "ROC-AUC": m.roc_auc,
      "PR-AUC": m.pr_auc,
    }));

  return (
    <div className="space-y-8">
      {/* Hero */}
      <div className="rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-500 p-8 text-white shadow-xl">
        <h1 className="text-2xl font-bold">Welcome to Spill-ML Dashboard</h1>
        <p className="mt-2 max-w-2xl text-indigo-100">
          ML-guided register spill prediction for LLVM's greedy register
          allocator. The Random Forest model achieves{" "}
          <span className="font-bold text-cyan-200">
            {data.improvement_factor}× improvement
          </span>{" "}
          over the weight-only baseline in PR-AUC.
        </p>
      </div>

      {/* Metric Cards */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          icon={Layers}
          label="Total Intervals"
          value={data.total_intervals.toLocaleString()}
          sub={`${data.programs_count} programs`}
          color="text-indigo-700"
          gradient="bg-gradient-to-br from-indigo-500 to-indigo-600"
        />
        <MetricCard
          icon={Target}
          label="Spill Rate"
          value={`${data.spill_rate}%`}
          sub={`${data.spilled_count} spilled intervals`}
          color="text-rose-600"
          gradient="bg-gradient-to-br from-rose-500 to-rose-600"
        />
        <MetricCard
          icon={Award}
          label="Best PR-AUC"
          value={data.best_pr_auc}
          sub={`${data.best_model} model`}
          color="text-emerald-600"
          gradient="bg-gradient-to-br from-emerald-500 to-emerald-600"
        />
        <MetricCard
          icon={Zap}
          label="Hard Intervals"
          value={data.hard_intervals.toLocaleString()}
          sub={`${data.hard_spill_rate}% spill rate (0 free regs)`}
          color="text-amber-600"
          gradient="bg-gradient-to-br from-amber-500 to-amber-600"
        />
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Model Comparison */}
        <div className="col-span-2 rounded-2xl bg-white p-6 shadow-md">
          <h3 className="mb-4 text-lg font-semibold text-slate-700">
            <BarChart3 className="mb-1 mr-2 inline" size={20} />
            Model Performance (5-Fold CV)
          </h3>
          <ResponsiveContainer width="100%" height={320}>
            <BarChart data={barData} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11 }}
                angle={-15}
                textAnchor="end"
                height={60}
              />
              <YAxis domain={[0, 1]} tick={{ fontSize: 12 }} />
              <Tooltip
                contentStyle={{ borderRadius: "0.75rem", border: "none", boxShadow: "0 4px 24px rgba(0,0,0,0.1)" }}
              />
              <Legend />
              <Bar dataKey="ROC-AUC" fill="#6366f1" radius={[6, 6, 0, 0]} />
              <Bar dataKey="PR-AUC" fill="#10b981" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Spill Distribution Pie */}
        <div className="rounded-2xl bg-white p-6 shadow-md">
          <h3 className="mb-4 text-lg font-semibold text-slate-700">
            Spill Distribution
          </h3>
          <ResponsiveContainer width="100%" height={320}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={5}
                dataKey="value"
                label={({ name, percent }) =>
                  `${name} ${(percent * 100).toFixed(1)}%`
                }
              >
                {pieData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Project-level results */}
      {projects && (
        <div className="rounded-2xl bg-white p-6 shadow-md">
          <h3 className="mb-4 text-lg font-semibold text-slate-700">
            <Cpu className="mb-1 mr-2 inline" size={20} />
            Leave-One-Project-Out Generalization
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="px-4 py-3 font-medium">Project</th>
                  <th className="px-4 py-3 font-medium">Hard Intervals</th>
                  <th className="px-4 py-3 font-medium">Spilled</th>
                  <th className="px-4 py-3 font-medium">Model PR-AUC</th>
                  <th className="px-4 py-3 font-medium">Baseline PR-AUC</th>
                  <th className="px-4 py-3 font-medium">Model F1</th>
                  <th className="px-4 py-3 font-medium">Baseline F1</th>
                </tr>
              </thead>
              <tbody>
                {projects.leave_project_out.map((p) => (
                  <tr
                    key={p.project}
                    className="border-b border-slate-100 transition-colors hover:bg-slate-50"
                  >
                    <td className="px-4 py-3 font-semibold capitalize text-indigo-700">
                      {p.project}
                    </td>
                    <td className="px-4 py-3">{p.hard}</td>
                    <td className="px-4 py-3">{p.spilled}</td>
                    <td className="px-4 py-3 font-semibold text-emerald-600">
                      {p.model_pr}
                    </td>
                    <td className="px-4 py-3 text-slate-500">{p.base_pr}</td>
                    <td className="px-4 py-3 font-semibold text-emerald-600">
                      {p.model_f1}
                    </td>
                    <td className="px-4 py-3 text-slate-500">{p.base_f1}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

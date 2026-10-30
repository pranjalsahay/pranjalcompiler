import { Routes, Route, NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  GitCompareArrows,
  BarChart3,
  FlaskConical,
  Database,
  BrainCircuit,
  Menu,
  X,
  FileDown,
} from "lucide-react";
import { useState } from "react";
import Dashboard from "./pages/Dashboard";
import Models from "./pages/Models";
import Features from "./pages/Features";
import Predict from "./pages/Predict";
import DataExplorer from "./pages/DataExplorer";
import Thresholds from "./pages/Thresholds";

const links = [
  { to: "/", icon: LayoutDashboard, label: "Dashboard" },
  { to: "/models", icon: GitCompareArrows, label: "Models" },
  { to: "/features", icon: BarChart3, label: "Features" },
  { to: "/thresholds", icon: FlaskConical, label: "Thresholds" },
  { to: "/predict", icon: BrainCircuit, label: "Predict" },
  { to: "/data", icon: Database, label: "Dataset" },
];

export default function App() {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex h-screen bg-slate-50 text-slate-800">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 transform bg-gradient-to-b from-indigo-950 to-indigo-900 
                     text-white shadow-2xl transition-transform duration-300 ease-in-out
                     lg:static lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex items-center gap-3 border-b border-indigo-800 px-6 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-indigo-500 font-bold text-lg shadow-lg">
            S
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight">Spill-ML</h1>
            <p className="text-xs text-indigo-300">Register Spill Predictor</p>
          </div>
          <button
            className="ml-auto lg:hidden"
            onClick={() => setOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <nav className="mt-6 space-y-1 px-3">
          {links.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-4 py-2.5 text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? "bg-white/15 text-white shadow-md"
                    : "text-indigo-200 hover:bg-white/10 hover:text-white"
                }`
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="absolute bottom-0 left-0 right-0 border-t border-indigo-800 p-4">
          <div className="rounded-lg bg-indigo-800/50 p-3 text-center">
            <p className="text-xs text-indigo-300">LLVM Greedy RegAlloc</p>
            <p className="mt-1 text-xs font-semibold text-cyan-400">
              ML-Guided Spill Decisions
            </p>
          </div>
        </div>
      </aside>

      {/* Overlay */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Main */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top bar */}
        <header className="flex h-16 items-center gap-4 border-b border-slate-200 bg-white px-4 shadow-sm lg:px-8">
          <button
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
            onClick={() => setOpen(true)}
          >
            <Menu size={20} />
          </button>
          <h2 className="text-lg font-semibold text-slate-700">
            Spill Prediction Dashboard
          </h2>
          <div className="ml-auto flex items-center gap-3">
            <a
              href="/api/download-pdf"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 shadow-sm transition-all hover:bg-indigo-100"
            >
              <FileDown size={14} />
              Documentation (PDF)
            </a>
            <span className="inline-flex items-center rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-700">
              ● Model Online
            </span>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-8">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/models" element={<Models />} />
            <Route path="/features" element={<Features />} />
            <Route path="/thresholds" element={<Thresholds />} />
            <Route path="/predict" element={<Predict />} />
            <Route path="/data" element={<DataExplorer />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

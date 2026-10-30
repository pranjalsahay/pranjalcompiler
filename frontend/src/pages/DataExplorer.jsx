import { useEffect, useState } from "react";
import { getDataset, getPrograms } from "../api";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";

export default function DataExplorer() {
  const [data, setData] = useState(null);
  const [programs, setPrograms] = useState([]);
  const [page, setPage] = useState(1);
  const [program, setProgram] = useState("");
  const [spilledOnly, setSpilledOnly] = useState(false);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = (p, prog, spilled) => {
    setLoading(true);
    setError(null);
    getDataset({
      page: p,
      per_page: 50,
      program: prog || undefined,
      spilled_only: spilled || undefined,
    })
      .then((res) => {
        setData(res);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Failed to load dataset:", err);
        setError("Unable to load dataset from backend.");
        setLoading(false);
      });
  };

  useEffect(() => {
    load(1, "", false);
    getPrograms().then(setPrograms).catch(console.error);
  }, []);

  useEffect(() => {
    load(page, program, spilledOnly);
  }, [page, program, spilledOnly]);

  if (loading && !data) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-500 border-t-transparent" />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="flex h-64 flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
        <p className="font-semibold text-rose-700">{error}</p>
        <button
          onClick={() => load(page, program, spilledOnly)}
          className="mt-4 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow hover:bg-indigo-700"
        >
          Retry
        </button>
      </div>
    );
  }

  const columns = data.data.length > 0 ? Object.keys(data.data[0]) : [];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-800">Dataset Explorer</h2>
        <p className="mt-1 text-slate-500">
          Browse the training dataset — {data.total.toLocaleString()} intervals
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-white p-4 shadow-md">
        <div className="flex items-center gap-2">
          <Search size={16} className="text-slate-400" />
          <select
            value={program}
            onChange={(e) => {
              setProgram(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
          >
            <option value="">All Programs</option>
            {programs.map((p) => (
              <option key={p.program} value={p.program}>
                {p.program} ({p.spilled}/{p.intervals})
              </option>
            ))}
          </select>
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={spilledOnly}
            onChange={(e) => {
              setSpilledOnly(e.target.checked);
              setPage(1);
            }}
            className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          />
          <span className="text-slate-600">Spilled only</span>
        </label>
        <span className="ml-auto text-sm text-slate-400">
          Page {data.page} of {data.total_pages}
        </span>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl bg-white shadow-md">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50">
            <tr>
              {columns.map((col) => (
                <th
                  key={col}
                  className="whitespace-nowrap border-b border-slate-200 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500"
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.data.map((row, i) => (
              <tr
                key={i}
                className={`border-b border-slate-100 transition-colors hover:bg-slate-50 ${
                  row.spilled === 1 ? "bg-rose-50/50" : ""
                }`}
              >
                {columns.map((col) => (
                  <td
                    key={col}
                    className={`whitespace-nowrap px-4 py-2.5 font-mono text-xs ${
                      col === "spilled"
                        ? row[col] === 1
                          ? "font-bold text-rose-600"
                          : "text-emerald-600"
                        : "text-slate-700"
                    }`}
                  >
                    {row[col]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-center gap-2">
        <button
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          disabled={page <= 1}
          className="flex items-center gap-1 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 disabled:opacity-40"
        >
          <ChevronLeft size={16} /> Prev
        </button>

        {Array.from({ length: Math.min(5, data.total_pages) }, (_, i) => {
          const p =
            data.total_pages <= 5
              ? i + 1
              : Math.max(1, Math.min(page - 2, data.total_pages - 4)) + i;
          return (
            <button
              key={p}
              onClick={() => setPage(p)}
              className={`flex h-9 w-9 items-center justify-center rounded-lg text-sm font-medium transition-colors ${
                p === page
                  ? "bg-indigo-600 text-white shadow"
                  : "border border-slate-300 text-slate-600 hover:bg-slate-100"
              }`}
            >
              {p}
            </button>
          );
        })}

        <button
          onClick={() => setPage((p) => Math.min(data.total_pages, p + 1))}
          disabled={page >= data.total_pages}
          className="flex items-center gap-1 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 disabled:opacity-40"
        >
          Next <ChevronRight size={16} />
        </button>
      </div>

      {/* Program spill stats */}
      {programs.length > 0 && (
        <div className="rounded-2xl bg-white p-6 shadow-md">
          <h3 className="mb-4 text-lg font-semibold text-slate-700">
            Per-Program Spill Summary
          </h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {programs.slice(0, 12).map((p) => (
              <div
                key={p.program}
                className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3 transition-all hover:border-indigo-300 hover:shadow"
                role="button"
                onClick={() => {
                  setProgram(p.program);
                  setPage(1);
                }}
              >
                <div>
                  <p className="text-sm font-semibold text-slate-700">
                    {p.program}
                  </p>
                  <p className="text-xs text-slate-400">
                    {p.intervals} intervals
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-rose-600">
                    {p.spilled} spills
                  </p>
                  <p className="text-xs text-slate-400">{p.spill_rate}%</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

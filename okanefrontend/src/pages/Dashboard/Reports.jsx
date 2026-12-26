import { useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { TrendingUp, TrendingDown, BarChart2, Calendar, Minus } from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import API from "../../api";
import { DATA_CHANGED_EVENT, parseLocalDate } from "../../utils/finance";
import "./Dashboard.css";

const MONTH_NAMES = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

/* Unified muted editorial palette */
const CHART = {
  grid: "#e9e6df",
  axis: "#7c7a72",
  income: "#2f5d4e",
  expense: "#786a56",
};
const CAT_PALETTE = [
  "#26292c", "#786a56", "#2f5d4e", "#465b6b",
  "#5f5a53", "#8a7a64", "#3d544c", "#6c6962",
];

function currencySymbol(c) {
  if (c === "USD") return "$";
  if (c === "EUR") return "€";
  if (c === "GBP") return "£";
  if (c === "JPY") return "¥";
  return "₹";
}

function Reports() {
  const { user } = useOutletContext();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  const sym = currencySymbol(user?.currency);
  const fmt = (n, decimals = 2) =>
    `${sym}${Number(n || 0).toLocaleString("en-IN", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })}`;
  const fmtShort = (n) => {
    const abs = Math.abs(n);
    if (abs >= 1_00_00_000) return `${sym}${(n / 1_00_00_000).toFixed(1)}Cr`;
    if (abs >= 1_00_000)    return `${sym}${(n / 1_00_000).toFixed(1)}L`;
    if (abs >= 1_000)       return `${sym}${(n / 1_000).toFixed(1)}k`;
    return fmt(n, 0);
  };

  useEffect(() => {
    const fetchTx = () => {
      API.get("/transactions")
        .then((r) => setTransactions(r.data))
        .catch(() => setError("Failed to load report data."))
        .finally(() => setLoading(false));
    };
    fetchTx();
    window.addEventListener(DATA_CHANGED_EVENT, fetchTx);
    return () => window.removeEventListener(DATA_CHANGED_EVENT, fetchTx);
  }, []);

  const yearTx = useMemo(
    () => transactions.filter((t) => parseLocalDate(t.transactionDate).getFullYear() === selectedYear),
    [transactions, selectedYear]
  );

  const monthlyData = useMemo(() =>
    MONTH_NAMES.map((name, i) => {
      const m = i + 1;
      const income  = yearTx.filter(t => t.type === "INCOME"  && parseLocalDate(t.transactionDate).getMonth() + 1 === m).reduce((s, t) => s + Number(t.amount), 0);
      const expense = yearTx.filter(t => t.type === "EXPENSE" && parseLocalDate(t.transactionDate).getMonth() + 1 === m).reduce((s, t) => s + Number(t.amount), 0);
      return { name, income, expense, net: income - expense };
    }),
    [yearTx]
  );

  const totalIncome  = yearTx.filter(t => t.type === "INCOME") .reduce((s, t) => s + Number(t.amount), 0);
  const totalExpense = yearTx.filter(t => t.type === "EXPENSE").reduce((s, t) => s + Number(t.amount), 0);
  const netSavings   = totalIncome - totalExpense;
  const savingsRate  = totalIncome > 0 ? ((netSavings / totalIncome) * 100).toFixed(1) : "0.0";

  const catMap = {};
  yearTx.filter(t => t.type === "EXPENSE").forEach(t => {
    const c = t.categoryName || "Other";
    catMap[c] = (catMap[c] || 0) + Number(t.amount);
  });
  const catEntries = Object.entries(catMap).sort((a, b) => b[1] - a[1]).slice(0, 7);
  const maxCat = catEntries[0]?.[1] || 1;

  const years = Array.from(new Set([
    ...Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i),
    ...transactions.map(t => new Date(t.transactionDate).getFullYear()),
  ])).sort((a, b) => b - a);

  const maxAbs = Math.max(...monthlyData.map(r => Math.max(r.income, r.expense)), 1);

  if (loading) return <div className="reports-loading">Building report…</div>;
  if (error)   return <div className="reports-error">{error}</div>;

  return (
    <div className="reports-root">

      {/* ── Top toolbar ── */}
      <div className="reports-toolbar">
        <div className="reports-toolbar-left">
          <span className="reports-toolbar-label">Annual Overview</span>
        </div>
        <div className="reports-year-pick">
          <Calendar size={13} className="reports-year-icon" />
          <select
            value={selectedYear}
            onChange={e => setSelectedYear(Number(e.target.value))}
            className="reports-year-select"
          >
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>

      {/* ── Stat strip ── */}
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-card-label">Total Income</div>
          <div className="stat-card-value">{fmt(totalIncome, 0)}</div>
          <span className="stat-card-badge up"><TrendingUp size={10} />{selectedYear}</span>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Total Expense</div>
          <div className="stat-card-value">{fmt(totalExpense, 0)}</div>
          <span className="stat-card-badge down"><TrendingDown size={10} />{selectedYear}</span>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Net Savings</div>
          <div className="stat-card-value" style={{ color: netSavings >= 0 ? "var(--color-income)" : "var(--color-expense)" }}>
            {netSavings >= 0 ? "+" : ""}{fmt(netSavings, 0)}
          </div>
          <span className={`stat-card-badge ${netSavings >= 0 ? "up" : "down"}`}>
            {netSavings >= 0 ? <TrendingUp size={10} /> : <TrendingDown size={10} />} Balance
          </span>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Savings Rate</div>
          <div className="stat-card-value">{savingsRate}%</div>
          <span className={`stat-card-badge ${parseFloat(savingsRate) > 0 ? "up" : "down"}`}>
            <BarChart2 size={10} /> Of income
          </span>
        </div>
      </div>

      {/* ── Cash-flow chart ── */}
      <div className="dash-card cf-card">
        <div className="dash-card-header">
          <div>
            <div className="dash-card-title">Cash Flow</div>
            <div className="dash-card-heading">Monthly Income vs Expense — {selectedYear}</div>
          </div>
          <div className="dash-card-legend">
            <div className="legend-label"><span className="legend-pip income-pip" />Income</div>
            <div className="legend-label"><span className="legend-pip expense-pip" />Expense</div>
          </div>
        </div>

        {yearTx.length === 0 ? (
          <div className="no-data-msg">No transactions recorded for {selectedYear}</div>
        ) : (
          <div className="chart-frame chart-frame--tall">
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={monthlyData} margin={{ top: 12, right: 12, left: 4, bottom: 4 }}>
                <defs>
                  <linearGradient id="cfIncGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={CHART.income} stopOpacity={0.18} />
                    <stop offset="85%" stopColor={CHART.income} stopOpacity={0.04} />
                    <stop offset="100%" stopColor={CHART.income} stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="cfExpGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={CHART.expense} stopOpacity={0.2} />
                    <stop offset="85%" stopColor={CHART.expense} stopOpacity={0.04} />
                    <stop offset="100%" stopColor={CHART.expense} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={CHART.grid} strokeDasharray="0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: CHART.axis, fontWeight: 500, fontFamily: "Inter, sans-serif" }}
                  tickLine={false}
                  axisLine={{ stroke: CHART.grid, strokeWidth: 1 }}
                  dy={6}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: CHART.axis, fontWeight: 500, fontFamily: "Inter, sans-serif" }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => fmtShort(v)}
                  width={56}
                  tickCount={5}
                />
                <Tooltip
                  cursor={{ stroke: CHART.grid, strokeWidth: 1, strokeDasharray: "4 4" }}
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    const inc = payload.find(p => p.dataKey === "income")?.value ?? 0;
                    const exp = payload.find(p => p.dataKey === "expense")?.value ?? 0;
                    const net = inc - exp;
                    return (
                      <div className="rc-tip rc-tip--wide">
                        <div className="rc-tip-header">
                          <span className="rc-tip-date">{label}</span>
                          <span className="rc-tip-year">{selectedYear}</span>
                        </div>
                        <div className="rc-tip-divider" />
                        <div className="rc-tip-row">
                          <span className="rc-tip-dot" style={{ background: CHART.income }} />
                          <span className="rc-tip-label">Income</span>
                          <span className="rc-tip-val rc-tip-val--sm">{fmtShort(inc)}</span>
                        </div>
                        <div className="rc-tip-row">
                          <span className="rc-tip-dot" style={{ background: CHART.expense }} />
                          <span className="rc-tip-label">Expense</span>
                          <span className="rc-tip-val rc-tip-val--sm">{fmtShort(exp)}</span>
                        </div>
                        <div className="rc-tip-divider" />
                        <div className="rc-tip-row">
                          <span className="rc-tip-label rc-tip-label--net">Net</span>
                          <span className="rc-tip-val" style={{ color: net >= 0 ? CHART.income : "#9b4a42" }}>
                            {net >= 0 ? "+" : ""}{fmtShort(net)}
                          </span>
                        </div>
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="income"
                  name="Income"
                  stroke={CHART.income}
                  strokeWidth={2}
                  fill="url(#cfIncGrad)"
                  dot={false}
                  activeDot={{ r: 4, fill: "#fff", stroke: CHART.income, strokeWidth: 2 }}
                />
                <Area
                  type="monotone"
                  dataKey="expense"
                  name="Expense"
                  stroke={CHART.expense}
                  strokeWidth={2}
                  fill="url(#cfExpGrad)"
                  dot={false}
                  activeDot={{ r: 4, fill: "#fff", stroke: CHART.expense, strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* ── Bottom grid: monthly table + category breakdown ── */}
      <div className="reports-bottom-grid">

        {/* Monthly Summary table */}
        <div className="dash-card">
          <div className="dash-card-header">
            <div>
              <div className="dash-card-title">Breakdown</div>
              <div className="dash-card-heading">Monthly Summary</div>
            </div>
          </div>

          <table className="monthly-table">
            <thead>
              <tr>
                <th>Month</th>
                <th>Income</th>
                <th>Expense</th>
                <th>Bar</th>
                <th>Net</th>
              </tr>
            </thead>
            <tbody>
              {monthlyData.map((row) => {
                const incW = ((row.income  / maxAbs) * 100).toFixed(1);
                const expW = ((row.expense / maxAbs) * 100).toFixed(1);
                const hasData = row.income > 0 || row.expense > 0;
                return (
                  <tr key={row.name} className={hasData ? "" : "monthly-row-empty"}>
                    <td className="monthly-month">{row.name}</td>
                    <td className="monthly-income">{hasData ? fmtShort(row.income) : "—"}</td>
                    <td className="monthly-expense">{hasData ? fmtShort(row.expense) : "—"}</td>
                    <td className="monthly-bar-cell">
                      <div className="monthly-bar-track">
                        <div className="monthly-bar-inc" style={{ width: `${incW}%` }} />
                        <div className="monthly-bar-exp" style={{ width: `${expW}%` }} />
                      </div>
                    </td>
                    <td className="monthly-net">
                      {hasData ? (
                        <span className={row.net >= 0 ? "net-positive" : "net-negative"}>
                          {row.net >= 0 ? "+" : ""}{fmtShort(row.net)}
                        </span>
                      ) : (
                        <span className="monthly-dash">
                          <Minus size={12} />
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Top Categories */}
        <div className="dash-card">
          <div className="dash-card-header">
            <div>
              <div className="dash-card-title">Spending</div>
              <div className="dash-card-heading">Top Categories</div>
            </div>
            {catEntries.length > 0 && (
              <div className="cat-total-badge">{fmt(totalExpense, 0)}</div>
            )}
          </div>

          {catEntries.length === 0 ? (
            <div className="no-data-msg">No expense data for {selectedYear}</div>
          ) : (
            <div className="cat-list">
              {catEntries.map(([cat, amt], idx) => {
                const barW = ((amt / maxCat) * 100).toFixed(1);
                const share = totalExpense > 0 ? ((amt / totalExpense) * 100).toFixed(1) : "0";
                const color = CAT_PALETTE[idx % CAT_PALETTE.length];
                return (
                  <div key={cat} className="cat-row">
                    <div className="cat-row-meta">
                      <div className="cat-name-wrap">
                        <span className="cat-pip" style={{ background: color }} />
                        <span className="cat-name">{cat}</span>
                      </div>
                      <div className="cat-amounts">
                        <span className="cat-amt">{fmtShort(amt)}</span>
                        <span className="cat-share">{share}%</span>
                      </div>
                    </div>
                    <div className="cat-bar-track">
                      <div
                        className="cat-bar-fill"
                        style={{ width: `${barW}%`, background: color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

export default Reports;

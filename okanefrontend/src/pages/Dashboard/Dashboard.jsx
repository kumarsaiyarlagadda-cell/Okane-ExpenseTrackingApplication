import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell,
} from "recharts";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import {
  AlertCircle, ArrowRight, BarChart2,
  ChevronLeft, ChevronRight, CreditCard, Lightbulb,
  Plus, Target, TrendingDown, TrendingUp,
  Wallet, Zap,
  /* icon map imports */
  UtensilsCrossed, ShoppingCart, ShoppingBag, Briefcase,
  Car, Plane, HeartPulse, Clapperboard,
  Smartphone, Home, BookOpen, TrendingUp as InvestIcon,
  Receipt, RepeatIcon, FileBarChart2, CircleDollarSign,
} from "lucide-react";
import API from "../../api";
import AddTransactionModal from "../../components/AddTransactionModal";
import {
  DATA_CHANGED_EVENT,
  PREFS_CHANGED_EVENT,
  formatCurrency,
  formatShortCurrency,
  getDefaultDashboardPrefs,
  parseLocalDate,
} from "../../utils/finance";
import "./Dashboard.css";

const MONTH_NAMES = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const FULL_MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

/* Unified muted editorial palette */
const CHART = {
  grid: "#e9e6df",
  axis: "#7c7a72",
  accent: "#786a56",
  income: "#2f5d4e",
  expense: "#786a56",
};
const CAT_COLORS = [
  "#26292c", "#786a56", "#2f5d4e", "#465b6b",
  "#5f5a53", "#8a7a64", "#3d544c", "#6c6962",
];

/* Category → Lucide icon + restrained muted tone */
const CAT_ICON_MAP = [
  { keys: ["food", "dining", "restaurant", "eat", "meal", "biryani", "snack"], icon: UtensilsCrossed, color: "#786a56" },
  { keys: ["grocer", "grocery", "supermarket", "market"],                      icon: ShoppingCart,    color: "#2f5d4e" },
  { keys: ["shop", "shopping", "cloth", "apparel", "fashion"],                 icon: ShoppingBag,     color: "#52504a" },
  { keys: ["salary", "payroll", "wage"],                                       icon: Briefcase,       color: "#2f5d4e" },
  { keys: ["transport", "taxi", "cab", "auto", "fuel", "petrol", "commute"],   icon: Car,             color: "#465b6b" },
  { keys: ["travel", "flight", "hotel", "trip", "vacation"],                   icon: Plane,           color: "#465b6b" },
  { keys: ["health", "medical", "doctor", "hospital", "pharma", "medicine"],   icon: HeartPulse,      color: "#8e4a42" },
  { keys: ["entertain", "movie", "ott", "netflix", "sport", "game"],           icon: Clapperboard,    color: "#5f5a53" },
  { keys: ["bill", "mobile", "phone", "internet", "recharge"],                 icon: Smartphone,      color: "#465b6b" },
  { keys: ["rent", "housing", "home", "maintenance"],                          icon: Home,            color: "#786a56" },
  { keys: ["edu", "school", "college", "course", "book", "tuition"],           icon: BookOpen,        color: "#3d544c" },
  { keys: ["invest", "stock", "mutual", "fund", "sip"],                        icon: InvestIcon,      color: "#2f5d4e" },
  { keys: ["freelance", "contract", "consulting"],                             icon: Receipt,         color: "#465b6b" },
  { keys: ["subscription", "recurring"],                                       icon: RepeatIcon,      color: "#5f5a53" },
  { keys: ["income", "revenue", "earning"],                                    icon: CircleDollarSign, color: "#2f5d4e" },
];

const DEFAULT_TX_ICON = { icon: Receipt, color: "#786a56" };

function pickTxIcon(name = "") {
  const k = name.toLowerCase();
  return CAT_ICON_MAP.find(({ keys }) => keys.some((kw) => k.includes(kw))) || DEFAULT_TX_ICON;
}

const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
};

export default function Dashboard() {
  const { user } = useOutletContext();
  const navigate = useNavigate();
  const curCode = user?.currency || "INR";
  const fmt = (_, n, dec = 0) => formatCurrency(curCode, n, dec);
  const fmtShort = (_, n) => formatShortCurrency(curCode, n);
  const currency = curCode;

  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dashPrefs, setDashPrefs] = useState(getDefaultDashboardPrefs);

  const today = new Date();
  const [monthOffset, setMonthOffset] = useState(() => (getDefaultDashboardPrefs().defaultDashboardPeriod === "Last Month" ? -1 : 0));
  const [trendGranularity, setTrendGranularity] = useState("monthly"); // "daily" | "monthly"

  const periodDate = new Date(today.getFullYear(), today.getMonth() + monthOffset, 1);
  const periodMonth = periodDate.getMonth();
  const periodYear = periodDate.getFullYear();
  const periodLabel = `${FULL_MONTHS[periodMonth]} ${periodYear}`;

  const [addTxOpen, setAddTxOpen] = useState(false);
  const [addTxType, setAddTxType] = useState("EXPENSE");

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const [txRes, bRes, gRes] = await Promise.all([
        API.get("/transactions"),
        API.get("/budgets"),
        API.get("/goals"),
      ]);
      setTransactions(txRes.data || []);
      setBudgets(bRes.data || []);
      setGoals(gRes.data || []);
    } catch {
      setError("Failed to load live financial dashboard data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const onData = () => load();
    const onPrefs = () => setDashPrefs(getDefaultDashboardPrefs());
    window.addEventListener(DATA_CHANGED_EVENT, onData);
    window.addEventListener(PREFS_CHANGED_EVENT, onPrefs);
    return () => {
      window.removeEventListener(DATA_CHANGED_EVENT, onData);
      window.removeEventListener(PREFS_CHANGED_EVENT, onPrefs);
    };
  }, [load]);

  const periodTx = useMemo(() =>
    transactions.filter((t) => {
      const d = parseLocalDate(t.transactionDate);
      return d.getMonth() === periodMonth && d.getFullYear() === periodYear;
    }),
    [transactions, periodMonth, periodYear]
  );

  const prevMonth = periodMonth === 0 ? 11 : periodMonth - 1;
  const prevYear = periodMonth === 0 ? periodYear - 1 : periodYear;
  const prevTx = useMemo(() =>
    transactions.filter((t) => {
      const d = parseLocalDate(t.transactionDate);
      return d.getMonth() === prevMonth && d.getFullYear() === prevYear;
    }),
    [transactions, prevMonth, prevYear]
  );

  const sum = (arr, type) =>
    arr.filter((t) => t.type === type).reduce((s, t) => s + Number(t.amount), 0);

  const income = sum(periodTx, "INCOME");
  const expense = sum(periodTx, "EXPENSE");
  const savings = income - expense;
  const savRate = income > 0 ? ((savings / income) * 100) : 0;
  const balance = transactions.reduce((s, t) =>
    s + (t.type === "INCOME" ? Number(t.amount) : -Number(t.amount)), 0);

  const prevIncome = sum(prevTx, "INCOME");
  const prevExpense = sum(prevTx, "EXPENSE");
  const pctChange = (curr, prev) => {
    if (prev === 0) return curr > 0 ? 100 : 0;
    return ((curr - prev) / prev) * 100;
  };
  const incomeChg = pctChange(income, prevIncome);
  const expenseChg = pctChange(expense, prevExpense);

  // Category breakdown
  const catMap = useMemo(() => {
    const m = {};
    periodTx.filter((t) => t.type === "EXPENSE").forEach((t) => {
      const c = t.categoryName || "Other";
      m[c] = (m[c] || 0) + Number(t.amount);
    });
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [periodTx]);

  const catTotal = catMap.reduce((s, [, v]) => s + v, 0) || 1;

  // Spending trend chart data
  const daysInMonth = new Date(periodYear, periodMonth + 1, 0).getDate();
  const chartData = useMemo(() => {
    if (trendGranularity === "daily") {
      const arr = Array(daysInMonth).fill(0);
      periodTx.filter((t) => t.type === "EXPENSE").forEach((t) => {
        const day = parseLocalDate(t.transactionDate).getDate() - 1;
        if (day >= 0 && day < daysInMonth) arr[day] += Number(t.amount);
      });
      return arr.map((v, i) => ({ label: `${i + 1}`, amount: v }));
    } else {
      // Monthly overview for the whole year
      return MONTH_NAMES.map((name, mIdx) => {
        const amt = transactions
          .filter((t) => {
            const d = parseLocalDate(t.transactionDate);
            return t.type === "EXPENSE" && d.getMonth() === mIdx && d.getFullYear() === periodYear;
          })
          .reduce((s, t) => s + Number(t.amount), 0);
        return { label: name, amount: amt };
      });
    }
  }, [trendGranularity, daysInMonth, periodTx, transactions, periodYear]);

  // Budget calculations
  const budgetStatus = useMemo(() =>
    budgets
      .filter((b) => b.month === periodMonth + 1 && b.year === periodYear)
      .map((b) => {
        const actualSpent = transactions
          .filter((t) => {
            const d = parseLocalDate(t.transactionDate);
            return d.getMonth() + 1 === b.month && d.getFullYear() === b.year && t.type === "EXPENSE";
          })
          .reduce((s, t) => s + Number(t.amount), 0);
        const pct = b.amount > 0 ? (actualSpent / b.amount) * 100 : 0;
        return { ...b, spent: actualSpent, pct, remaining: b.amount - actualSpent };
      }),
    [budgets, transactions, periodMonth, periodYear]
  );

  // Dynamic AI Financial Insights
  const insights = useMemo(() => {
    const list = [];
    if (transactions.length === 0) return list;

    if (prevExpense > 0 && expense !== prevExpense) {
      const d = Math.abs(((expense - prevExpense) / prevExpense * 100)).toFixed(0);
      const dir = expense < prevExpense ? "decreased" : "increased";
      list.push(`Your spending ${dir} by ${d}% compared with last month (${MONTH_NAMES[prevMonth]}).`);
    }

    if (catMap.length > 0) {
      list.push(`You spent the most on ${catMap[0][0]} (${fmt(currency, catMap[0][1], 0)}) this month.`);
    }

    if (budgetStatus.length > 0) {
      const b = budgetStatus[0];
      if (b.pct > 100) {
        list.push(`You have exceeded your monthly budget limit by ${fmt(currency, Math.abs(b.remaining), 0)}.`);
      } else {
        list.push(`You are currently using ${b.pct.toFixed(0)}% of your monthly budget limit.`);
      }
    }

    if (savRate > 0) {
      list.push(`Your net savings rate is ${savRate.toFixed(1)}% — ${savRate >= 20 ? "Solid financial control!" : "Target 20%+ for healthy reserves."}`);
    }

    if (catMap.length > 1) {
      list.push(`${catMap[1][0]} is your second-highest spending category at ${fmt(currency, catMap[1][1], 0)}.`);
    }

    return list.slice(0, 5);
  }, [transactions, prevExpense, expense, prevMonth, catMap, budgetStatus, savRate, currency]);

  if (loading) return <div className="dashboard-state">Loading financial dashboard data…</div>;
  if (error) return (
    <div className="dashboard-state dashboard-error">
      <AlertCircle size={28} /><span>{error}</span>
    </div>
  );

  return (
    <div className="ov-root">
      {/* ── 1. Hero & Period Selector ── */}
      <section className="ov-hero">
        <div className="ov-hero-left">
          <h1 className="ov-greeting">
            {greeting()}, {user?.fullName?.split(" ")[0] || "there"}
          </h1>
          <p className="ov-sub">Here is your financial status for <strong>{periodLabel}</strong></p>
        </div>
        <div className="ov-period-nav">
          <button className="ov-period-btn" onClick={() => setMonthOffset((o) => o - 1)} title="Previous month">
            <ChevronLeft size={16} />
          </button>
          <span className="ov-period-label">{periodLabel}</span>
          <button
            className="ov-period-btn"
            onClick={() => setMonthOffset((o) => o + 1)}
            disabled={monthOffset >= 0}
            title="Next month"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </section>

      {/* ── 2. Summary Metric Cards ── */}
      <section className="ov-cards">
        {[
          {
            show: dashPrefs.showBalance !== false,
            icon: <Wallet size={17} />,
            label: "Total Balance",
            value: fmtShort(currency, balance),
            sub: "Cumulative net balance",
            tone: balance >= 0 ? "up" : "down",
            badge: balance >= 0 ? "Positive" : "Deficit",
            color: "#1e242b",
          },
          {
            show: dashPrefs.showIncome !== false,
            icon: <TrendingUp size={17} />,
            label: "Total Income",
            value: fmtShort(currency, income),
            sub: `vs ${MONTH_NAMES[prevMonth]}`,
            tone: incomeChg >= 0 ? "up" : "down",
            badge: `${incomeChg >= 0 ? "+" : ""}${incomeChg.toFixed(1)}%`,
            color: "#2f5d4e",
          },
          {
            show: dashPrefs.showExpenses !== false,
            icon: <TrendingDown size={17} />,
            label: "Total Expenses",
            value: fmtShort(currency, expense),
            sub: `vs ${MONTH_NAMES[prevMonth]}`,
            tone: expenseChg > 0 ? "down" : "up",
            badge: `${expenseChg >= 0 ? "+" : ""}${expenseChg.toFixed(1)}%`,
            color: "#786a56",
          },
          {
            show: dashPrefs.showSavings !== false,
            icon: <BarChart2 size={17} />,
            label: "Net Savings",
            value: fmtShort(currency, savings),
            sub: `${savRate.toFixed(1)}% savings rate`,
            tone: savings >= 0 ? "up" : "down",
            badge: savings >= 0 ? "Healthy" : "Deficit",
            color: savings >= 0 ? "#2f5d4e" : "#8e4a42",
          },
        ].filter((c) => c.show).map((card) => (
          <article className="ov-card" key={card.label} style={{ "--ov-card-color": card.color }}>
            <div className="ov-card-icon" style={{ background: "var(--bg-subtle)", color: card.color }}>
              {card.icon}
            </div>
            <div className="ov-card-label">{card.label}</div>
            <div className="ov-card-value tabular-nums" style={{ color: "var(--text-primary)" }}>{card.value}</div>
            <div className="ov-card-footer">
              <span className={`ov-badge ${card.tone}`}>{card.badge}</span>
              <span className="ov-card-sub">{card.sub}</span>
            </div>
          </article>
        ))}
      </section>

      {/* ── 3 + 4. Spending Trend & Category Breakdown ── */}
      <section className="ov-row ov-chart-row">
        <article className="ov-panel ov-trend-panel">
          <div className="ov-panel-header">
            <div>
              <div className="ov-panel-label">Expense Overview</div>
              <div className="ov-panel-title">
                {trendGranularity === "daily" ? `Daily Spending — ${periodLabel}` : `Monthly Spending — ${periodYear}`}
              </div>
            </div>
            <div className="granularity-toggle">
              <button
                type="button"
                className={`gran-btn ${trendGranularity === "daily" ? "active" : ""}`}
                onClick={() => setTrendGranularity("daily")}
              >
                Daily
              </button>
              <button
                type="button"
                className={`gran-btn ${trendGranularity === "monthly" ? "active" : ""}`}
                onClick={() => setTrendGranularity("monthly")}
              >
                Yearly
              </button>
            </div>
          </div>

          {periodTx.length === 0 ? (
            <div className="ov-empty">
              <BarChart2 size={32} className="ov-empty-icon" />
              <p>No transactions recorded for {periodLabel}</p>
              <button className="ov-link-btn" onClick={() => { setAddTxType("EXPENSE"); setAddTxOpen(true); }}>
                Add your first expense →
              </button>
            </div>
          ) : (
            <div className="chart-frame">
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={chartData} margin={{ top: 12, right: 12, left: 4, bottom: 4 }}>
                  <defs>
                    <linearGradient id="ovGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={CHART.accent} stopOpacity={0.22} />
                      <stop offset="85%" stopColor={CHART.accent} stopOpacity={0.04} />
                      <stop offset="100%" stopColor={CHART.accent} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke={CHART.grid} strokeDasharray="0" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: CHART.axis, fontWeight: 500, fontFamily: "Inter, sans-serif" }}
                    tickLine={false}
                    axisLine={{ stroke: CHART.grid, strokeWidth: 1 }}
                    dy={6}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: CHART.axis, fontWeight: 500, fontFamily: "Inter, sans-serif" }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => fmtShort(currency, v)}
                    width={56}
                    tickCount={5}
                  />
                  <Tooltip
                    cursor={{ stroke: CHART.grid, strokeWidth: 1, strokeDasharray: "4 4" }}
                    content={({ active, payload, label }) => {
                      if (!active || !payload?.length) return null;
                      return (
                        <div className="rc-tip">
                          <div className="rc-tip-date">
                            {trendGranularity === "daily" ? `${label} ${MONTH_NAMES[periodMonth]}` : label}
                          </div>
                          <div className="rc-tip-val">{fmt(currency, payload[0].value, 0)}</div>
                        </div>
                      );
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="amount"
                    stroke={CHART.accent}
                    strokeWidth={2}
                    fill="url(#ovGrad)"
                    dot={false}
                    activeDot={{ r: 4, fill: "#fff", stroke: CHART.accent, strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </article>

        <article className="ov-panel ov-donut-panel">
          <div className="ov-panel-header">
            <div>
              <div className="ov-panel-label">Spending by Category</div>
              <div className="ov-panel-title">Breakdown</div>
            </div>
          </div>

          {catMap.length === 0 ? (
            <div className="ov-empty">
              <p>No expense data available for {periodLabel}</p>
            </div>
          ) : (
            <>
              <div className="ov-donut-wrap">
                <div className="donut-chart-shell">
                  <ResponsiveContainer width="100%" height={190}>
                    <PieChart>
                      <Pie
                        data={catMap.slice(0, 6).map(([name, value]) => ({ name, value }))}
                        cx="50%"
                        cy="50%"
                        innerRadius={58}
                        outerRadius={78}
                        dataKey="value"
                        paddingAngle={2}
                        stroke="#fff"
                        strokeWidth={2}
                      >
                        {catMap.slice(0, 6).map(([name], idx) => (
                          <Cell key={name} fill={CAT_COLORS[idx % CAT_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        content={({ active, payload }) => {
                          if (!active || !payload?.length) return null;
                          const { name, value } = payload[0].payload;
                          const pct = ((value / catTotal) * 100).toFixed(1);
                          return (
                            <div className="rc-tip">
                              <div className="rc-tip-date">{name}</div>
                              <div className="rc-tip-val">{fmtShort(currency, value)}</div>
                              <div className="rc-tip-sub">{pct}% of total</div>
                            </div>
                          );
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="donut-center">
                    <span className="donut-center-label">Total</span>
                    <span className="donut-center-val">{fmtShort(currency, catTotal)}</span>
                  </div>
                </div>
              </div>
              <div className="ov-cat-list">
                {catMap.slice(0, 5).map(([name, amt], idx) => (
                  <div className="ov-cat-row" key={name}>
                    <span className="ov-cat-pip" style={{ background: CAT_COLORS[idx % CAT_COLORS.length] }} />
                    <span className="ov-cat-name">{name}</span>
                    <span className="ov-cat-pct">{((amt / catTotal) * 100).toFixed(0)}%</span>
                    <span className="ov-cat-amt">{fmtShort(currency, amt)}</span>
                  </div>
                ))}
              </div>
              <Link to="/categories" className="ov-view-all">View all categories <ArrowRight size={13} /></Link>
            </>
          )}
        </article>
      </section>

      {/* ── 5 + 6. Recent Activity & Budget Progress ── */}
      <section className="ov-row ov-mid-row">
        <article className="ov-panel">
          <div className="ov-panel-header">
            <div>
              <div className="ov-panel-label">Recent Activity</div>
              <div className="ov-panel-title">Transactions</div>
            </div>
            <Link to="/transactions" className="ov-header-link">View all <ArrowRight size={13} /></Link>
          </div>

          {periodTx.length === 0 ? (
            <div className="ov-empty">
              <p>No recent transactions in {periodLabel}</p>
              <button className="ov-link-btn" onClick={() => { setAddTxType("EXPENSE"); setAddTxOpen(true); }}>Add transaction →</button>
            </div>
          ) : (
            <div className="ov-tx-list">
              {periodTx.slice(0, Number(dashPrefs.recentTransactionsCount || 6)).map((tx) => {
                const isInc = tx.type === "INCOME";
                return (
                  <div className="ov-tx-row" key={tx.transactionId}>
                    <div className="ov-tx-icon">
                  {(() => {
                    const { icon: TxIcon, color } = pickTxIcon(tx.categoryName || "");
                    return (
                      <div className="ov-tx-icon-inner" style={{ background: "var(--bg-subtle)", color }}>
                        <TxIcon size={15} strokeWidth={1.85} />
                      </div>
                    );
                  })()}
                </div>
                    <div className="ov-tx-copy">
                      <strong>{tx.title}</strong>
                      <span>{tx.categoryName || "General"} · {tx.paymentMethod || "UPI"} · {parseLocalDate(tx.transactionDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
                    </div>
                    <div className={`ov-tx-amt tabular-nums ${isInc ? "inc" : "exp"}`}>
                      {isInc ? "+" : "−"}{fmt(currency, Math.abs(tx.amount), 2)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </article>

        <article className="ov-panel">
          <div className="ov-panel-header">
            <div>
              <div className="ov-panel-label">Budget Limits</div>
              <div className="ov-panel-title">Monthly Budget Progress</div>
            </div>
            <Link to="/budgets" className="ov-header-link">Manage <ArrowRight size={13} /></Link>
          </div>

          {budgetStatus.length === 0 ? (
            <div className="ov-empty">
              <CreditCard size={28} className="ov-empty-icon" />
              <p>No monthly budget set for {periodLabel}</p>
              <button className="ov-link-btn" onClick={() => navigate("/budgets")}>Configure budget →</button>
            </div>
          ) : (
            <div className="ov-budget-list">
              {budgetStatus.map((b) => {
                const over = b.pct > 100;
                const warn = b.pct >= 80;
                return (
                  <div className="ov-budget-row" key={b.budgetId}>
                    <div className="ov-budget-meta">
                      <span className="ov-budget-name">{FULL_MONTHS[b.month - 1]} {b.year} Target</span>
                      <span className={`ov-budget-tag ${over ? "over" : warn ? "warn" : "ok"}`}>
                        {over ? "Budget Exceeded" : warn ? "Near Limit" : "On Track"}
                      </span>
                    </div>
                    <div className="ov-budget-amounts">
                      <span>{fmt(currency, b.spent, 0)} <em>of {fmt(currency, b.amount, 0)}</em></span>
                      <strong className={over ? "text-red" : ""}>{b.pct.toFixed(0)}%</strong>
                    </div>
                    <div className="ov-budget-bar-bg">
                      <div
                        className={`ov-budget-bar-fill ${over ? "over" : warn ? "warn" : "ok"}`}
                        style={{ width: `${Math.min(b.pct, 100).toFixed(1)}%` }}
                      />
                    </div>
                    {over && (
                      <div className="ov-over-msg" style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <AlertCircle size={14} /> Over by {fmt(currency, b.spent - b.amount, 0)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </article>
      </section>

      {/* ── 7 + 8. Income vs Expense Comparison & Financial Insights ── */}
      <section className="ov-row ov-lower-row">
        <article className="ov-panel ov-cmp-panel">
          <div className="ov-panel-header">
            <div>
              <div className="ov-panel-label">Comparison</div>
              <div className="ov-panel-title">Income vs Expense</div>
            </div>
          </div>
          <div className="ov-cmp-grid">
            {[
              { label: "Income", value: income, color: "var(--color-income)", icon: <TrendingUp size={15} /> },
              { label: "Expenses", value: expense, color: "var(--brand-gold)", icon: <TrendingDown size={15} /> },
              { label: "Net Savings", value: savings, color: savings >= 0 ? "var(--color-info)" : "var(--color-expense)", icon: <Wallet size={15} /> },
            ].map((item) => (
              <div className="ov-cmp-item" key={item.label}>
                <div className="ov-cmp-icon" style={{ color: item.color, background: "var(--bg-surface)", border: "1px solid var(--border-color)" }}>
                  {item.icon}
                </div>
                <div className="ov-cmp-label">{item.label}</div>
                <div className="ov-cmp-value tabular-nums" style={{ color: "var(--text-primary)" }}>
                  {item.value < 0 ? "−" : ""}{fmtShort(currency, Math.abs(item.value))}
                </div>
              </div>
            ))}
          </div>

          {(income > 0 || expense > 0) && (
            <div className="ov-cmp-bars">
              {[
                { label: "Income", val: income, max: Math.max(income, expense, 1), color: CHART.income },
                { label: "Expenses", val: expense, max: Math.max(income, expense, 1), color: CHART.expense },
              ].map((b) => (
                <div className="ov-cmp-bar-row" key={b.label}>
                  <span className="ov-cmp-bar-label">{b.label}</span>
                  <div className="ov-cmp-bar-track">
                    <div
                      className="ov-cmp-bar-fill"
                      style={{ width: `${((b.val / b.max) * 100).toFixed(1)}%`, background: b.color }}
                    />
                  </div>
                  <span className="ov-cmp-bar-val">{fmtShort(currency, b.val)}</span>
                </div>
              ))}
            </div>
          )}
        </article>

        {/* AI Financial Insights */}
        <article className="ov-panel ov-insights-panel">
          <div className="ov-panel-header">
            <div>
              <div className="ov-panel-label">Financial Insights</div>
              <div className="ov-panel-title">Automated Data Analysis</div>
            </div>
            <Lightbulb size={18} className="ov-insights-icon" />
          </div>

          {insights.length === 0 ? (
            <div className="ov-empty">
              <Lightbulb size={28} className="ov-empty-icon" />
              <p>Add transaction data to generate financial insights.</p>
            </div>
          ) : (
            <div className="ov-insights-list">
              {insights.map((text, i) => (
                <div className="ov-insight-row" key={i}>
                  <span className="ov-insight-num">{i + 1}</span>
                  <p className="ov-insight-text">{text}</p>
                </div>
              ))}
            </div>
          )}
        </article>
      </section>

      {/* ── 9. Quick Action Shortcuts ── */}
      <section className="ov-row ov-bottom-row">
        <article className="ov-panel ov-qa-panel" style={{ width: "100%" }}>
          <div className="ov-panel-header">
            <div>
              <div className="ov-panel-label">Shortcuts</div>
              <div className="ov-panel-title">Quick Actions</div>
            </div>
            <Zap size={16} className="ov-insights-icon" />
          </div>
          <div className="ov-qa-grid">
            {[
              { icon: Plus,             label: "Add Expense",     action: () => { setAddTxType("EXPENSE"); setAddTxOpen(true); }, accent: "#1e242b" },
              { icon: CircleDollarSign, label: "Add Income",      action: () => { setAddTxType("INCOME");  setAddTxOpen(true); }, accent: "#2f5d4e" },
              { icon: CreditCard,       label: "Create Budget",   action: () => navigate("/budgets"),                            accent: "#465b6b" },
              { icon: Target,           label: "Add Goal",        action: () => navigate("/savings"),                            accent: "#5f5a53" },
              { icon: RepeatIcon,       label: "Recurring Bills", action: () => navigate("/subscriptions"),                      accent: "#786a56" },
              { icon: FileBarChart2,    label: "Generate Report", action: () => navigate("/reports"),                            accent: "#52504a" },
            ].map((qa) => (
              <button
                key={qa.label}
                className="ov-qa-btn"
                onClick={qa.action}
                style={{ "--qa-accent": qa.accent }}
              >
                <span className="ov-qa-icon" style={{ background: "var(--bg-subtle)", color: qa.accent }}>
                  <qa.icon size={17} strokeWidth={1.75} />
                </span>
                <span className="ov-qa-label">{qa.label}</span>
              </button>
            ))}
          </div>
        </article>
      </section>

      <AddTransactionModal
        isOpen={addTxOpen}
        onClose={() => setAddTxOpen(false)}
        onSuccess={() => { setAddTxOpen(false); load(); }}
        defaultType={addTxType}
      />
    </div>
  );
}

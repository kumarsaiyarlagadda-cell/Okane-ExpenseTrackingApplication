import { useCallback, useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import {
  AlertCircle,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart2,
  CheckCircle2,
  Lightbulb,
  Minus,
  PiggyBank,
  ShoppingBag,
  Tag,
  TrendingDown,
  TrendingUp,
  Wallet,
  Zap,
} from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell,
} from "recharts";
import API from "../../api";
import { DATA_CHANGED_EVENT, parseLocalDate } from "../../utils/finance";
import "./Dashboard.css";
import "./Insights.css";

/* ─── helpers ─────────────────────────────────────────────── */
const SYM = { USD: "$", EUR: "€", GBP: "£", JPY: "¥" };
const sym = (c) => SYM[c] || "₹";

const fmt = (s, n, dec = 0) =>
  `${s}${Number(n || 0).toLocaleString("en-IN", {
    minimumFractionDigits: dec,
    maximumFractionDigits: dec,
  })}`;

const fmtShort = (s, n) => {
  const abs = Math.abs(Number(n || 0));
  if (abs >= 1e7) return `${s}${(n / 1e7).toFixed(1)}Cr`;
  if (abs >= 1e5) return `${s}${(n / 1e5).toFixed(1)}L`;
  if (abs >= 1e3) return `${s}${(n / 1e3).toFixed(1)}k`;
  return fmt(s, n, 0);
};

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const FULL_MONTHS = ["January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"];

const CAT_COLORS = [
  "#26292c", "#786a56", "#2f5d4e", "#465b6b",
  "#5f5a53", "#8a7a64", "#3d544c", "#6c6962",
];

const CHART = {
  income: "#2f5d4e",
  expense: "#786a56",
  grid: "#e9e6df",
  axis: "#7c7a72",
};

/* ─── insight card configs ────────────────────────────────── */
function buildInsightCards(data) {
  const {
    currency, income, expense, savings, savRate,
    prevIncome, prevExpense,
    catMap, budgetStatus, goals,
    yearIncome, yearExpense, yearSavings,
    transactions, periodLabel, periodMonth, periodYear,
  } = data;

  const s = sym(currency);
  const cards = [];

  /* 1 ── Spending vs last month */
  if (prevExpense > 0) {
    const diff = expense - prevExpense;
    const pct = Math.abs((diff / prevExpense) * 100).toFixed(1);
    const up = diff > 0;
    cards.push({
      id: "spending-mom",
      type: up ? "warning" : "success",
      icon: up ? TrendingUp : TrendingDown,
      title: up ? `Spending up ${pct}% vs last month` : `Spending down ${pct}% vs last month`,
      body: up
        ? `You spent ${fmt(s, Math.abs(diff), 0)} more than last month. Review your largest categories below.`
        : `Great discipline — you saved ${fmt(s, Math.abs(diff), 0)} compared to last month. Keep it up!`,
      badge: up ? `+${pct}%` : `-${pct}%`,
      badgeTone: up ? "down" : "up",
    });
  }

  /* 2 ── Top spending category */
  if (catMap.length > 0) {
    const [topCat, topAmt] = catMap[0];
    const pct = expense > 0 ? ((topAmt / expense) * 100).toFixed(1) : "0.0";
    cards.push({
      id: "top-category",
      type: "info",
      icon: ShoppingBag,
      title: `${topCat} is your top spend`,
      body: `You spent ${fmt(s, topAmt, 0)} on ${topCat} this month — ${pct}% of all expenses.`,
      badge: fmt(s, topAmt, 0),
      badgeTone: "neutral",
    });
  }

  /* 3 ── Savings rate */
  const srGood = savRate >= 20;
  const srOk   = savRate >= 10;
  cards.push({
    id: "savings-rate",
    type: srGood ? "success" : srOk ? "warning" : "danger",
    icon: PiggyBank,
    title: srGood
      ? "Excellent savings rate"
      : srOk
      ? "Savings rate needs improvement"
      : "Critical: savings rate is very low",
    body: income > 0
      ? `Your savings rate is ${savRate.toFixed(1)}% for ${periodLabel}. ${srGood ? "You're on track for strong financial health." : "Aim for 20%+ to build a solid financial buffer."}`
      : `No income recorded for ${periodLabel}. Add income transactions to track your savings rate.`,
    badge: income > 0 ? `${savRate.toFixed(1)}%` : "—",
    badgeTone: srGood ? "up" : srOk ? "neutral" : "down",
  });

  /* 4 ── Budget utilisation */
  budgetStatus.forEach((b) => {
    const over = b.pct >= 100;
    const warn = b.pct >= 80;
    if (over || warn) {
      cards.push({
        id: `budget-${b.budgetId}`,
        type: over ? "danger" : "warning",
        icon: AlertTriangle,
        title: over
          ? `Budget exceeded by ${fmt(s, Math.abs(b.remaining), 0)}`
          : `Budget ${b.pct.toFixed(0)}% used — nearing limit`,
        body: over
          ? `Your monthly budget limit has been exceeded. Consider cutting back on discretionary spending.`
          : `You have used ${fmt(s, b.spent, 0)} of your ${fmt(s, b.amount, 0)} budget. Only ${fmt(s, b.remaining, 0)} remaining.`,
        badge: `${b.pct.toFixed(0)}%`,
        badgeTone: over ? "down" : "warn",
      });
    }
  });

  /* 5 ── All goals on-track check */
  goals.forEach((g) => {
    const pct = g.targetAmount > 0 ? (g.currentAmount / g.targetAmount) * 100 : 0;
    const daysLeft = g.deadline
      ? Math.ceil((new Date(g.deadline) - new Date()) / 86400000)
      : null;
    if (pct >= 100) {
      cards.push({
        id: `goal-done-${g.goalId}`,
        type: "success",
        icon: CheckCircle2,
        title: `Goal reached: ${g.goalName}`,
        body: `You've hit your target of ${fmt(s, g.targetAmount, 0)}. Consider redirecting this allocation to a new goal or investment.`,
        badge: "100%",
        badgeTone: "up",
      });
    } else if (daysLeft !== null && daysLeft <= 14 && daysLeft >= 0 && pct < 100) {
      cards.push({
        id: `goal-due-${g.goalId}`,
        type: "warning",
        icon: AlertTriangle,
        title: `"${g.goalName}" deadline in ${daysLeft === 0 ? "today" : `${daysLeft} day${daysLeft > 1 ? "s" : ""}`}`,
        body: `You're at ${pct.toFixed(0)}% of ${fmt(s, g.targetAmount, 0)}. You still need ${fmt(s, g.targetAmount - g.currentAmount, 0)} more.`,
        badge: `${pct.toFixed(0)}%`,
        badgeTone: "warn",
      });
    }
  });

  /* 6 ── Income change */
  if (prevIncome > 0 && income !== prevIncome) {
    const diff = income - prevIncome;
    const pct = Math.abs((diff / prevIncome) * 100).toFixed(1);
    const up = diff > 0;
    cards.push({
      id: "income-mom",
      type: up ? "success" : "info",
      icon: up ? ArrowUpRight : ArrowDownRight,
      title: up ? `Income up ${pct}% this month` : `Income down ${pct}% this month`,
      body: up
        ? `You earned ${fmt(s, Math.abs(diff), 0)} more than last month.`
        : `Your income fell by ${fmt(s, Math.abs(diff), 0)} compared to last month. Review your income sources.`,
      badge: up ? `+${pct}%` : `-${pct}%`,
      badgeTone: up ? "up" : "down",
    });
  }

  /* 7 ── Net cashflow */
  cards.push({
    id: "net-cashflow",
    type: savings >= 0 ? "success" : "danger",
    icon: Wallet,
    title: savings >= 0 ? "Positive cashflow this month" : "Negative cashflow this month",
    body: savings >= 0
      ? `You netted ${fmt(s, savings, 0)} after all expenses for ${periodLabel}.`
      : `You overspent by ${fmt(s, Math.abs(savings), 0)} this month. Reduce expenses or increase income to rebalance.`,
    badge: fmtShort(s, savings),
    badgeTone: savings >= 0 ? "up" : "down",
  });

  /* 8 ── Annual savings progress */
  if (yearIncome > 0) {
    const yearSavRate = ((yearSavings / yearIncome) * 100).toFixed(1);
    cards.push({
      id: "annual-savings",
      type: "info",
      icon: BarChart2,
      title: `Annual savings rate: ${yearSavRate}%`,
      body: `This year you've earned ${fmtShort(s, yearIncome)}, spent ${fmtShort(s, yearExpense)}, and saved ${fmtShort(s, yearSavings)}.`,
      badge: `${yearSavRate}%`,
      badgeTone: Number(yearSavRate) >= 20 ? "up" : "neutral",
    });
  }

  /* 9 ── Second highest category */
  if (catMap.length > 1) {
    const [cat2, amt2] = catMap[1];
    cards.push({
      id: "second-category",
      type: "info",
      icon: Tag,
      title: `${cat2} is your #2 spending category`,
      body: `You spent ${fmt(s, amt2, 0)} on ${cat2} this month.`,
      badge: fmt(s, amt2, 0),
      badgeTone: "neutral",
    });
  }

  return cards;
}

/* ─── tone badge colours ───────────────────────────────────── */
const BADGE_STYLE = {
  up:      { bg: "rgba(47,93,78,0.10)",     color: "#2f5d4e" },
  down:    { bg: "rgba(142,74,66,0.10)",    color: "#8e4a42" },
  warn:    { bg: "rgba(120,106,86,0.12)",   color: "#665a48" },
  neutral: { bg: "rgba(82,80,74,0.09)",     color: "#52504a" },
};

const CARD_ACCENT = {
  success: "#2f5d4e",
  warning: "#786a56",
  danger:  "#8e4a42",
  info:    "#465b6b",
};

/* ═══════════════════════════════════════════════════════════ */

export default function Insights() {
  const { user } = useOutletContext();
  const currency  = user?.currency || "INR";
  const s         = sym(currency);

  const [transactions, setTransactions] = useState([]);
  const [budgets,      setBudgets]      = useState([]);
  const [goals,        setGoals]        = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState("");

  const today = new Date();
  const periodMonth = today.getMonth();
  const periodYear  = today.getFullYear();
  const periodLabel = `${FULL_MONTHS[periodMonth]} ${periodYear}`;

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const [txRes, bRes, gRes] = await Promise.all([
        API.get("/transactions"),
        API.get("/budgets"),
        API.get("/goals"),
      ]);
      setTransactions(txRes.data || []);
      setBudgets(bRes.data       || []);
      setGoals(gRes.data         || []);
    } catch {
      setError("Failed to load financial data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const onData = () => load();
    window.addEventListener(DATA_CHANGED_EVENT, onData);
    return () => window.removeEventListener(DATA_CHANGED_EVENT, onData);
  }, [load]);

  /* ── period transactions ── */
  const periodTx = useMemo(() =>
    transactions.filter((t) => {
      const d = parseLocalDate(t.transactionDate);
      return d.getMonth() === periodMonth && d.getFullYear() === periodYear;
    }),
    [transactions, periodMonth, periodYear]
  );

  const prevMonth = periodMonth === 0 ? 11 : periodMonth - 1;
  const prevYear  = periodMonth === 0 ? periodYear - 1 : periodYear;
  const prevTx    = useMemo(() =>
    transactions.filter((t) => {
      const d = parseLocalDate(t.transactionDate);
      return d.getMonth() === prevMonth && d.getFullYear() === prevYear;
    }),
    [transactions, prevMonth, prevYear]
  );

  const sum = (arr, type) =>
    arr.filter((t) => t.type === type).reduce((a, t) => a + Number(t.amount), 0);

  const income      = sum(periodTx, "INCOME");
  const expense     = sum(periodTx, "EXPENSE");
  const savings     = income - expense;
  const savRate     = income > 0 ? (savings / income) * 100 : 0;
  const prevIncome  = sum(prevTx, "INCOME");
  const prevExpense = sum(prevTx, "EXPENSE");

  /* ── annual ── */
  const yearTx = useMemo(() =>
    transactions.filter((t) => new Date(t.transactionDate).getFullYear() === periodYear),
    [transactions, periodYear]
  );
  const yearIncome  = sum(yearTx, "INCOME");
  const yearExpense = sum(yearTx, "EXPENSE");
  const yearSavings = yearIncome - yearExpense;

  /* ── category map ── */
  const catMap = useMemo(() => {
    const m = {};
    periodTx.filter((t) => t.type === "EXPENSE").forEach((t) => {
      const c = t.categoryName || "Other";
      m[c] = (m[c] || 0) + Number(t.amount);
    });
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [periodTx]);

  const catTotal = catMap.reduce((a, [, v]) => a + v, 0) || 1;

  /* ── budget status ── */
  const budgetStatus = useMemo(() =>
    budgets
      .filter((b) => b.month === periodMonth + 1 && b.year === periodYear)
      .map((b) => {
        const spent = transactions
          .filter((t) => {
            const d = new Date(t.transactionDate);
            return t.type === "EXPENSE"
              && d.getMonth() + 1 === b.month
              && d.getFullYear() === b.year;
          })
          .reduce((a, t) => a + Number(t.amount), 0);
        const pct = b.amount > 0 ? (spent / b.amount) * 100 : 0;
        return { ...b, spent, pct, remaining: b.amount - spent };
      }),
    [budgets, transactions, periodMonth, periodYear]
  );

  /* ── monthly trend for chart (12 months rolling) ── */
  const monthlyTrend = useMemo(() => {
    return MONTH_NAMES.map((name, i) => {
      const mInc = transactions
        .filter((t) => t.type === "INCOME" && new Date(t.transactionDate).getMonth() === i && new Date(t.transactionDate).getFullYear() === periodYear)
        .reduce((a, t) => a + Number(t.amount), 0);
      const mExp = transactions
        .filter((t) => t.type === "EXPENSE" && new Date(t.transactionDate).getMonth() === i && new Date(t.transactionDate).getFullYear() === periodYear)
        .reduce((a, t) => a + Number(t.amount), 0);
      return { name, income: mInc, expense: mExp, savings: mInc - mExp };
    });
  }, [transactions, periodYear]);

  /* ── insight cards ── */
  const insightCards = useMemo(() => buildInsightCards({
    currency, income, expense, savings, savRate,
    prevIncome, prevExpense,
    catMap, budgetStatus, goals,
    yearIncome, yearExpense, yearSavings,
    transactions, periodLabel, periodMonth, periodYear,
  }), [
    currency, income, expense, savings, savRate,
    prevIncome, prevExpense, catMap, budgetStatus, goals,
    yearIncome, yearExpense, yearSavings,
    transactions, periodLabel, periodMonth, periodYear,
  ]);

  /* ── KPI strip data ── */
  const kpis = [
    {
      label: "Monthly Income",
      value: fmtShort(s, income),
      icon: TrendingUp,
      color: "#2f5d4e",
      bg: "var(--color-income-bg)",
      sub: prevIncome > 0
        ? `${((income - prevIncome) / prevIncome * 100) >= 0 ? "+" : ""}${((income - prevIncome) / prevIncome * 100).toFixed(1)}% vs last month`
        : "No previous data",
    },
    {
      label: "Monthly Expenses",
      value: fmtShort(s, expense),
      icon: TrendingDown,
      color: "#8e4a42",
      bg: "var(--color-expense-bg)",
      sub: prevExpense > 0
        ? `${((expense - prevExpense) / prevExpense * 100) >= 0 ? "+" : ""}${((expense - prevExpense) / prevExpense * 100).toFixed(1)}% vs last month`
        : "No previous data",
    },
    {
      label: "Net Savings",
      value: fmtShort(s, savings),
      icon: PiggyBank,
      color: savings >= 0 ? "#465b6b" : "#8e4a42",
      bg: savings >= 0 ? "var(--color-info-bg)" : "var(--color-expense-bg)",
      sub: `${savRate.toFixed(1)}% savings rate`,
    },
    {
      label: "Annual Net",
      value: fmtShort(s, yearSavings),
      icon: BarChart2,
      color: yearSavings >= 0 ? "#2f5d4e" : "#8e4a42",
      bg: yearSavings >= 0 ? "var(--color-income-bg)" : "var(--color-expense-bg)",
      sub: `${periodYear} year to date`,
    },
  ];

  if (loading) {
    return (
      <div className="dashboard-state">
        <Zap size={18} style={{ color: "var(--brand-gold)", marginRight: 10 }} />
        Analysing your finances…
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard-state dashboard-error">
        <AlertCircle size={28} /><span>{error}</span>
      </div>
    );
  }

  return (
    <div className="ins-root">

      {/* ── KPI strip ── */}
      <div className="ins-kpi-grid">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div className="ins-kpi-card" key={k.label}>
              <div className="ins-kpi-icon" style={{ background: k.bg, color: k.color }}>
                <Icon size={18} />
              </div>
              <div className="ins-kpi-body">
                <span className="ins-kpi-label">{k.label}</span>
                <span className="ins-kpi-value" style={{ color: k.color }}>{k.value}</span>
                <span className="ins-kpi-sub">{k.sub}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Main content: insight cards + charts ── */}
      <div className="ins-layout">

        {/* ── Left: insight cards ── */}
        <div className="ins-cards-col">
          <div className="ins-section-header">
            <Lightbulb size={16} className="ins-lightbulb" />
            <span className="ins-section-title">Smart Insights</span>
            <span className="ins-section-sub">{periodLabel}</span>
          </div>

          {insightCards.length === 0 ? (
            <div className="ins-empty">
              <Lightbulb size={36} className="ins-lightbulb" />
              <p>Add transaction data to generate personalised insights.</p>
            </div>
          ) : (
            <div className="ins-cards-list">
              {insightCards.map((card, i) => {
                const Icon = card.icon;
                const accent = CARD_ACCENT[card.type] || "#465b6b";
                const bStyle = BADGE_STYLE[card.badgeTone] || BADGE_STYLE.neutral;
                return (
                  <div
                    key={card.id}
                    className="ins-card"
                    style={{ borderLeftColor: accent }}
                  >
                    <div className="ins-card-icon" style={{ background: `${accent}15`, color: accent }}>
                      <Icon size={15} />
                    </div>
                    <div className="ins-card-body">
                      <div className="ins-card-title">{card.title}</div>
                      <div className="ins-card-text">{card.body}</div>
                    </div>
                    <span
                      className="ins-card-badge"
                      style={{ background: bStyle.bg, color: bStyle.color }}
                    >
                      {card.badge}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ── Right: charts ── */}
        <div className="ins-charts-col">

          {/* Income vs Expense trend chart */}
          <div className="ins-panel">
            <div className="ins-panel-header">
              <div className="ins-panel-label">Monthly Trend</div>
              <div className="ins-panel-title">{periodYear} Income vs Expenses</div>
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={monthlyTrend} margin={{ top: 4, right: 4, bottom: 0, left: -10 }}>
                <defs>
                  <linearGradient id="insInc" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={CHART.income} stopOpacity={0.18} />
                    <stop offset="100%" stopColor={CHART.income} stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="insExp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={CHART.expense} stopOpacity={0.18} />
                    <stop offset="100%" stopColor={CHART.expense} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={CHART.grid} strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 9, fill: CHART.axis }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 9, fill: CHART.axis }} tickLine={false} axisLine={false} tickFormatter={(v) => fmtShort(s, v)} width={48} />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    return (
                      <div className="rc-tip" style={{ minWidth: 130 }}>
                        <div className="rc-tip-date">{label}</div>
                        {payload.map((p) => (
                          <div className="rc-tip-row" key={p.dataKey}>
                            <span className="rc-tip-dot" style={{ background: p.color }} />
                            <span className="rc-tip-label">{p.dataKey}</span>
                            <span className="rc-tip-val--sm">{fmtShort(s, p.value)}</span>
                          </div>
                        ))}
                      </div>
                    );
                  }}
                />
                <Area type="monotone" dataKey="income"  stroke={CHART.income}  strokeWidth={2} fill="url(#insInc)" dot={false} />
                <Area type="monotone" dataKey="expense" stroke={CHART.expense} strokeWidth={2} fill="url(#insExp)" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
            <div className="ins-legend">
              <span className="ins-legend-dot" style={{ background: CHART.income }} /> Income
              <span className="ins-legend-dot" style={{ background: CHART.expense }} /> Expenses
            </div>
          </div>

          {/* Category donut */}
          {catMap.length > 0 && (
            <div className="ins-panel">
              <div className="ins-panel-header">
                <div className="ins-panel-label">Spending Breakdown</div>
                <div className="ins-panel-title">Categories — {periodLabel}</div>
              </div>
              <div className="ins-donut-wrap">
                <ResponsiveContainer width={160} height={160}>
                  <PieChart>
                    <Pie
                      data={catMap.slice(0, 6).map(([name, value]) => ({ name, value }))}
                      cx="50%" cy="50%"
                      innerRadius={46} outerRadius={66}
                      dataKey="value" paddingAngle={2}
                      stroke="#fff" strokeWidth={2}
                    >
                      {catMap.slice(0, 6).map(([name], idx) => (
                        <Cell key={name} fill={CAT_COLORS[idx % CAT_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const { name, value } = payload[0].payload;
                        return (
                          <div className="rc-tip">
                            <div className="rc-tip-date">{name}</div>
                            <div className="rc-tip-val">{fmtShort(s, value)}</div>
                          </div>
                        );
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="ins-cat-list">
                  {catMap.slice(0, 6).map(([name, amt], idx) => (
                    <div className="ins-cat-row" key={name}>
                      <span className="ins-cat-pip" style={{ background: CAT_COLORS[idx % CAT_COLORS.length] }} />
                      <span className="ins-cat-name">{name}</span>
                      <span className="ins-cat-pct">{((amt / catTotal) * 100).toFixed(0)}%</span>
                      <span className="ins-cat-amt">{fmtShort(s, amt)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Monthly savings bar */}
          <div className="ins-panel">
            <div className="ins-panel-header">
              <div className="ins-panel-label">Savings</div>
              <div className="ins-panel-title">Month-by-month net savings</div>
            </div>
            <div className="ins-savings-list">
              {monthlyTrend.map((m) => {
                const pos = m.savings >= 0;
                const maxAbs = Math.max(...monthlyTrend.map((x) => Math.abs(x.savings)), 1);
                const pct = Math.min((Math.abs(m.savings) / maxAbs) * 100, 100);
                return (
                  <div className="ins-sav-row" key={m.name}>
                    <span className="ins-sav-label">{m.name}</span>
                    <div className="ins-sav-track">
                      <div
                        className="ins-sav-fill"
                        style={{
                          width: `${pct}%`,
                          background: pos ? CHART.income : "#8e4a42",
                        }}
                      />
                    </div>
                    <span className="ins-sav-val" style={{ color: pos ? CHART.income : "#8e4a42" }}>
                      {pos ? "+" : ""}{fmtShort(s, m.savings)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

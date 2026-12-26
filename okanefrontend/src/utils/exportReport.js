/**
 * exportReport.js
 * Five export modes:
 *   csv        — Professional financial report (all data, single CSV)
 *   excel      — Transactions + Categories + Summaries (multi-section CSV, .csv)
 *   monthly    — Income, expenses, savings, categories for the current month
 *   yearly     — Full-year financial summary
 *   budget     — Budget vs actual spending
 *
 * PDF uses jsPDF + jspdf-autotable (already installed).
 * "Excel" output is a UTF-8 BOM CSV — Excel opens it natively without an extra library.
 */

import jsPDF from "jspdf";
import autoTablePlugin from "jspdf-autotable";
import API from "../api";

/* ─── helpers ──────────────────────────────────────────────── */

// Helvetica in jsPDF does not reliably contain currency glyphs. PDF-safe labels
// keep exported amounts readable in every viewer instead of showing garbled text.
const SYM = { USD: "$", EUR: "EUR ", GBP: "GBP ", JPY: "JPY ", INR: "INR " };
const sym = (c) => SYM[c] || "INR ";

const fmtAmt = (s, n) =>
  `${s}${Number(n || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const escapeCell = (v) => {
  const s = String(v ?? "");
  return s.includes(",") || s.includes('"') || s.includes("\n")
    ? `"${s.replace(/"/g, '""')}"`
    : s;
};

const toCsv = (headers, rows) =>
  [headers, ...rows].map((r) => r.map(escapeCell).join(",")).join("\r\n");

const downloadCsv = (filename, content) => {
  const BOM = "\uFEFF"; // UTF-8 BOM so Excel opens with correct encoding
  const blob = new Blob([BOM + content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
};

const stamp = () => new Date().toISOString().slice(0, 10);

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/* ─── shared data fetcher ───────────────────────────────────── */

async function fetchAll() {
  const [txRes, bRes, gRes] = await Promise.all([
    API.get("/transactions"),
    API.get("/budgets"),
    API.get("/goals"),
  ]);
  return {
    transactions: txRes.data || [],
    budgets: bRes.data || [],
    goals: gRes.data || [],
  };
}

/* ─── PDF helpers ───────────────────────────────────────────── */

const PDF_COLORS = {
  headerBg: [23, 23, 21],
  headerText: [255, 255, 255],
  stripBg: [246, 245, 242],
  border: [228, 225, 218],
  title: [23, 23, 21],
  muted: [124, 122, 114],
  income: [47, 93, 78],
  expense: [142, 74, 66],
  gold: [120, 106, 86],
  lavender: [70, 91, 107],
};

function pdfHeader(doc, title, subtitle) {
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();

  doc.setFillColor(250, 249, 246);
  doc.rect(0, 0, W, H, "F");

  // Brand banner
  doc.setFillColor(...PDF_COLORS.headerBg);
  doc.rect(0, 0, W, 62, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(...PDF_COLORS.headerText);
  doc.text("OKANE", 28, 24);

  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.text("PERSONAL FINANCE MANAGER", 28, 36);

  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text(title, W / 2, 25, { align: "center" });

  doc.setFontSize(8.5);
  doc.setFont("helvetica", "normal");
  doc.text(subtitle, W / 2, 38, { align: "center" });

  doc.setFontSize(7.5);
  doc.text(`Generated ${new Date().toLocaleDateString()}`, W - 28, 28, { align: "right" });
  doc.text("Confidential", W - 28, 40, { align: "right" });

  return 82; // starting Y after banner
}

function pdfFooter(doc) {
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const pages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setDrawColor(...PDF_COLORS.border);
    doc.setLineWidth(0.5);
    doc.line(28, H - 29, W - 28, H - 29);
    doc.setFontSize(7.5);
    doc.setTextColor(...PDF_COLORS.muted);
    doc.text("OKANE  |  Confidential financial report", 28, H - 14);
    doc.text(`Page ${i} of ${pages}`, W - 28, H - 14, { align: "right" });
  }
}

function pdfSectionTitle(doc, title, subtitle, y) {
  const W = doc.internal.pageSize.getWidth();
  doc.setFillColor(...PDF_COLORS.headerBg);
  doc.roundedRect(28, y - 13, 4, 25, 2, 2, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...PDF_COLORS.title);
  doc.text(title, 40, y);
  if (subtitle) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...PDF_COLORS.muted);
    doc.text(subtitle, W - 28, y, { align: "right" });
  }
  return y + 15;
}

const pdfTableBase = {
  styles: {
    font: "helvetica",
    fontSize: 8,
    cellPadding: 6,
    textColor: PDF_COLORS.title,
    lineColor: PDF_COLORS.border,
    lineWidth: 0.25,
  },
  headStyles: {
    fillColor: PDF_COLORS.headerBg,
    textColor: PDF_COLORS.headerText,
    fontStyle: "bold",
    fontSize: 8,
    cellPadding: 7,
  },
  alternateRowStyles: { fillColor: PDF_COLORS.stripBg },
  margin: { left: 28, right: 28 },
  tableLineColor: PDF_COLORS.border,
  tableLineWidth: 0.25,
};

function autoTable(doc, options = {}) {
  autoTablePlugin(doc, {
    ...pdfTableBase,
    ...options,
    styles: { ...pdfTableBase.styles, ...(options.styles || {}) },
    headStyles: { ...pdfTableBase.headStyles, ...(options.headStyles || {}) },
    alternateRowStyles: { ...pdfTableBase.alternateRowStyles, ...(options.alternateRowStyles || {}) },
    margin: { ...pdfTableBase.margin, ...(options.margin || {}), left: 28, right: 28 },
  });
}

/* ─── 1. CSV — Professional Financial Report ────────────────── */

export async function exportCsvReport(currency = "INR") {
  const s = sym(currency);
  const fmt = (n) => fmtAmt(s, n);
  const now = new Date();

  const { transactions, budgets, goals } = await fetchAll();

  const totalIncome = transactions
    .filter((t) => t.type === "INCOME")
    .reduce((sum, t) => sum + Number(t.amount), 0);
  const totalExpense = transactions
    .filter((t) => t.type === "EXPENSE")
    .reduce((sum, t) => sum + Number(t.amount), 0);
  const netSavings = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? ((netSavings / totalIncome) * 100).toFixed(1) + "%" : "0.0%";

  // Transactions
  const txHeaders = ["Date", "Title", "Type", "Category", "Payment Method", "Amount", "Description"];
  const txRows = [...transactions]
    .sort((a, b) => new Date(b.transactionDate) - new Date(a.transactionDate))
    .map((t) => [
      t.transactionDate,
      t.title,
      t.type,
      t.categoryName || "Uncategorized",
      t.paymentMethod || "—",
      fmt(t.amount),
      t.description || "",
    ]);

  // Monthly summary
  const monthMap = {};
  transactions.forEach((t) => {
    const d = new Date(t.transactionDate);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    if (!monthMap[key]) monthMap[key] = { income: 0, expense: 0 };
    if (t.type === "INCOME") monthMap[key].income += Number(t.amount);
    if (t.type === "EXPENSE") monthMap[key].expense += Number(t.amount);
  });
  const summaryHeaders = ["Month", "Income", "Expenses", "Net Savings", "Savings Rate"];
  const summaryRows = Object.entries(monthMap)
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([month, { income, expense }]) => {
      const net = income - expense;
      const rate = income > 0 ? ((net / income) * 100).toFixed(1) + "%" : "0.0%";
      return [month, fmt(income), fmt(expense), fmt(net), rate];
    });

  // Goals
  const goalHeaders = ["Goal", "Target", "Saved", "Remaining", "Progress %", "Deadline"];
  const goalRows = goals.map((g) => {
    const pct =
      g.targetAmount > 0
        ? ((g.currentAmount / g.targetAmount) * 100).toFixed(1) + "%"
        : "0.0%";
    return [
      g.goalName,
      fmt(g.targetAmount),
      fmt(g.currentAmount),
      fmt(Math.max(g.targetAmount - g.currentAmount, 0)),
      pct,
      g.deadline || "",
    ];
  });

  // Budgets
  const budgetHeaders = ["Budget", "Month", "Year", "Allocated", "Spent", "Remaining", "Usage %"];
  const budgetRows = budgets.map((b) => {
    const spent = transactions
      .filter(
        (t) =>
          t.type === "EXPENSE" &&
          new Date(t.transactionDate).getMonth() + 1 === b.month &&
          new Date(t.transactionDate).getFullYear() === b.year
      )
      .reduce((sum, t) => sum + Number(t.amount), 0);
    const remaining = Math.max(b.amount - spent, 0);
    const pct = b.amount > 0 ? ((spent / b.amount) * 100).toFixed(1) + "%" : "0.0%";
    return [
      b.name || `Budget #${b.budgetId}`,
      MONTH_NAMES[(b.month || 1) - 1],
      b.year,
      fmt(b.amount),
      fmt(spent),
      fmt(remaining),
      pct,
    ];
  });

  const combined = [
    `OKANE — Professional Financial Report`,
    `Exported: ${now.toLocaleString()}`,
    ``,
    `=== EXECUTIVE SUMMARY ===`,
    `Total income,${fmt(totalIncome)}`,
    `Total expenses,${fmt(totalExpense)}`,
    `Net savings,${fmt(netSavings)}`,
    `Savings rate,${savingsRate}`,
    ``,
    `HOW TO READ THIS REPORT`,
    `Transactions lists every recorded movement. Monthly Summary shows how income and expenses change over time. Savings Goals and Budgets highlight progress and remaining capacity.`,
    ``,
    `=== TRANSACTIONS ===`,
    toCsv(txHeaders, txRows),
    ``,
    `=== MONTHLY SUMMARY ===`,
    toCsv(summaryHeaders, summaryRows),
    ``,
    `=== SAVINGS GOALS ===`,
    toCsv(goalHeaders, goalRows),
    ``,
    `=== BUDGETS ===`,
    toCsv(budgetHeaders, budgetRows),
  ].join("\r\n");

  downloadCsv(`okane-financial-report-${stamp()}.csv`, combined);
}

/* ─── 2. PDF — Professional Financial Report ────────────────── */

export async function exportPdfReport(currency = "INR") {
  const s = sym(currency);
  const fmt = (n) => fmtAmt(s, n);

  const { transactions, budgets, goals } = await fetchAll();

  const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  doc.setProperties({
    title: "Okane Professional Financial Report",
    subject: "Personal finance overview, insights, transactions, goals, and budgets",
    author: "Okane",
    creator: "Okane Personal Finance Manager",
  });

  let y = pdfHeader(doc, "Professional Financial Report", "Complete financial overview — all time");

  // ── Summary stats block ──
  const totalIncome = transactions
    .filter((t) => t.type === "INCOME")
    .reduce((s, t) => s + Number(t.amount), 0);
  const totalExpense = transactions
    .filter((t) => t.type === "EXPENSE")
    .reduce((s, t) => s + Number(t.amount), 0);
  const netSavings = totalIncome - totalExpense;
  const savingsRate =
    totalIncome > 0 ? ((netSavings / totalIncome) * 100).toFixed(1) : "0.0";

  doc.setFillColor(...PDF_COLORS.stripBg);
  doc.roundedRect(14, y, W - 28, 56, 4, 4, "F");

  doc.setFontSize(8);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...PDF_COLORS.muted);
  doc.text("FINANCIAL SUMMARY", 22, y + 10);

  const statW = (W - 28) / 4;
  const stats = [
    { label: "Total Income", value: fmt(totalIncome), color: PDF_COLORS.income },
    { label: "Total Expenses", value: fmt(totalExpense), color: PDF_COLORS.expense },
    { label: "Net Savings", value: fmt(netSavings), color: netSavings >= 0 ? PDF_COLORS.income : PDF_COLORS.expense },
    { label: "Savings Rate", value: `${savingsRate}%`, color: PDF_COLORS.gold },
  ];

  stats.forEach((st, i) => {
    const x = 22 + i * statW;
    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...PDF_COLORS.muted);
    doc.text(st.label.toUpperCase(), x, y + 28);
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...st.color);
    doc.text(st.value, x, y + 44);
  });

  y += 68;

  // ── Financial Analysis & Insights ──
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...PDF_COLORS.title);
  y = pdfSectionTitle(doc, "Financial Analysis & Key Insights", "What the numbers suggest", y);

  // Calculate insights
  const insights = [];
  
  // Savings rate insight
  const sr = Number(savingsRate);
  if (sr >= 50) {
    insights.push("✓ Excellent savings rate above 50% — You're building wealth rapidly.");
  } else if (sr >= 30) {
    insights.push("✓ Healthy savings rate between 30-50% — Good financial discipline.");
  } else if (sr >= 10) {
    insights.push("⚠ Moderate savings rate between 10-30% — Consider reducing expenses.");
  } else if (sr >= 0) {
    insights.push("⚠ Low savings rate below 10% — Review budget and cut non-essential spending.");
  } else {
    insights.push("✗ Negative savings — Expenses exceed income. Immediate budget review needed.");
  }

  // Category analysis
  const catMap = {};
  const expenseTxs = transactions.filter((t) => t.type === "EXPENSE");
  expenseTxs.forEach((t) => {
    const c = t.categoryName || "Uncategorized";
    catMap[c] = (catMap[c] || 0) + Number(t.amount);
  });
  
  const topCategory = Object.entries(catMap).sort((a, b) => b[1] - a[1])[0];
  if (topCategory) {
    const topPct = totalExpense > 0 ? ((topCategory[1] / totalExpense) * 100).toFixed(1) : 0;
    insights.push(`• Top spending category is "${topCategory[0]}" at ${fmt(topCategory[1])} (${topPct}% of expenses).`);
  }

  // Transaction frequency
  const avgMonthlyTx = transactions.length > 0 ? (transactions.length / 12).toFixed(0) : 0;
  insights.push(`• Recording average of ${avgMonthlyTx} transactions per month.`);

  // Payment method analysis
  const paymentMap = {};
  transactions.forEach((t) => {
    const pm = t.paymentMethod || "Other";
    paymentMap[pm] = (paymentMap[pm] || 0) + 1;
  });
  const topPayment = Object.entries(paymentMap).sort((a, b) => b[1] - a[1])[0];
  if (topPayment) {
    insights.push(`• Most used payment method: ${topPayment[0]} (${topPayment[1]} transactions).`);
  }

  // Goals progress
  if (goals.length > 0) {
    const completedGoals = goals.filter(g => g.currentAmount >= g.targetAmount).length;
    const inProgressGoals = goals.length - completedGoals;
    insights.push(`• ${completedGoals} of ${goals.length} savings goals completed. ${inProgressGoals} in progress.`);
  }

  // Draw insights box
  doc.setFillColor(252, 250, 245);
  doc.setDrawColor(...PDF_COLORS.border);
  doc.setLineWidth(1);
  doc.roundedRect(14, y, W - 28, insights.length * 18 + 16, 4, 4, "FD");

  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(60, 60, 60);
  
  insights.forEach((insight, idx) => {
    const lines = doc.splitTextToSize(insight, W - 60);
    lines.forEach((line, lineIdx) => {
      doc.text(line, 24, y + 12 + (idx * 18) + (lineIdx * 10));
    });
  });

  y += insights.length * 18 + 28;

  // ── Spending Pattern Analysis ──
  if (Object.keys(catMap).length > 0) {
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...PDF_COLORS.title);
    y = pdfSectionTitle(doc, "Spending Pattern Analysis", "Where expenses are concentrated", y);

    const catTotal = Object.values(catMap).reduce((a, b) => a + b, 0);
    const sortedCats = Object.entries(catMap).sort((a, b) => b[1] - a[1]).slice(0, 6);

    autoTable(doc, {
      startY: y,
      head: [["Category", "Amount", "% of Total", "Observation"]],
      body: sortedCats.map(([name, amount]) => {
        const pct = catTotal > 0 ? (amount / catTotal) * 100 : 0;
        let obs = "";
        if (pct > 40) obs = "Dominant spending area";
        else if (pct > 25) obs = "Major expense category";
        else if (pct > 15) obs = "Significant spending";
        else obs = "Moderate expense";
        
        return [
          name,
          fmt(amount),
          pct.toFixed(1) + "%",
          obs
        ];
      }),
      styles: { fontSize: 7.5, cellPadding: 4, textColor: PDF_COLORS.title },
      headStyles: {
        fillColor: PDF_COLORS.headerBg,
        textColor: [255, 255, 255],
        fontStyle: "bold",
        fontSize: 7.5,
      },
      alternateRowStyles: { fillColor: PDF_COLORS.stripBg },
      columnStyles: { 
        1: { halign: "right", fontStyle: "bold" },
        2: { halign: "right" }
      },
      margin: { left: 14, right: 14 },
      tableLineColor: PDF_COLORS.border,
      tableLineWidth: 0.3,
    });

    y = doc.lastAutoTable.finalY + 16;
  }

  // ── Recommendations ──
  if (y > 600) {
    doc.addPage();
    y = pdfHeader(doc, "Professional Financial Report", "Recommendations & Action Items");
  }

  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...PDF_COLORS.title);
  y = pdfSectionTitle(doc, "Financial Recommendations", "Practical next steps", y);

  const recommendations = [];
  
  // Based on savings rate
  if (sr < 20 && totalIncome > 0) {
    recommendations.push("1. Savings Rate Improvement: Your current savings rate is below 20%. Consider the 50/30/20 rule: 50% needs, 30% wants, 20% savings.");
  }
  
  // Budget recommendations
  if (budgets.length === 0) {
    recommendations.push("2. Budget Creation: No budgets detected. Set monthly spending limits for major categories to control expenses.");
  }

  // Top spending category recommendation
  if (topCategory && topCategory[1] > totalExpense * 0.35) {
    recommendations.push(`3. Category Review: "${topCategory[0]}" accounts for over 35% of total expenses. Review if this aligns with your financial priorities.`);
  }

  // Goal recommendations
  if (goals.length === 0) {
    recommendations.push("4. Savings Goals: Create specific savings goals (emergency fund, vacation, down payment) to stay motivated.");
  } else {
    const avgProgress = goals.reduce((sum, g) => {
      return sum + (g.targetAmount > 0 ? (g.currentAmount / g.targetAmount) : 0);
    }, 0) / goals.length;
    if (avgProgress < 0.25) {
      recommendations.push("5. Goal Acceleration: Average goal progress is under 25%. Consider allocating more to savings monthly.");
    }
  }

  // General advice
  recommendations.push("6. Regular Reviews: Review this report monthly to track progress and adjust spending patterns as needed.");

  // Draw recommendations box
  doc.setFillColor(245, 252, 245);
  doc.setDrawColor(180, 220, 180);
  doc.setLineWidth(1);
  doc.roundedRect(14, y, W - 28, recommendations.length * 20 + 16, 4, 4, "FD");

  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(40, 80, 40);
  
  recommendations.forEach((rec, idx) => {
    const lines = doc.splitTextToSize(rec, W - 60);
    let lineY = y + 12 + (idx * 20);
    lines.forEach((line) => {
      doc.text(line, 24, lineY);
      lineY += 10;
    });
  });

  y += recommendations.length * 20 + 28;

  // Add page break if needed
  if (y > 660) {
    doc.addPage();
    y = pdfHeader(doc, "Professional Financial Report", "Transaction Details");
  }

  // ── Transactions table ──
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...PDF_COLORS.title);
  y = pdfSectionTitle(doc, "Transaction History", "Detailed ledger", y);

  autoTable(doc, {
    startY: y,
    head: [["Date", "Title", "Category", "Type", "Payment", "Amount"]],
    body: [...transactions]
      .sort((a, b) => new Date(b.transactionDate) - new Date(a.transactionDate))
      .slice(0, 100)
      .map((t) => [
        t.transactionDate,
        t.title,
        t.categoryName || "Uncategorized",
        t.type,
        t.paymentMethod || "—",
        fmt(t.amount),
      ]),
    styles: { fontSize: 7, cellPadding: 4, textColor: PDF_COLORS.title },
    headStyles: {
      fillColor: PDF_COLORS.headerBg,
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 7,
    },
    alternateRowStyles: { fillColor: PDF_COLORS.stripBg },
    columnStyles: { 5: { halign: "right", fontStyle: "bold" } },
    margin: { left: 14, right: 14 },
    tableLineColor: PDF_COLORS.border,
    tableLineWidth: 0.3,
  });

  y = doc.lastAutoTable.finalY + 16;

  // ── Goals table ──
  if (goals.length > 0) {
    if (y > 680) { doc.addPage(); y = pdfHeader(doc, "Professional Financial Report", "Savings Goals"); }
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...PDF_COLORS.title);
    y = pdfSectionTitle(doc, "Savings Goals", "Progress toward targets", y);

    autoTable(doc, {
      startY: y,
      head: [["Goal", "Target", "Saved", "Remaining", "Progress", "Deadline"]],
      body: goals.map((g) => {
        const pct =
          g.targetAmount > 0
            ? ((g.currentAmount / g.targetAmount) * 100).toFixed(1) + "%"
            : "0.0%";
        return [
          g.goalName,
          fmt(g.targetAmount),
          fmt(g.currentAmount),
          fmt(Math.max(g.targetAmount - g.currentAmount, 0)),
          pct,
          g.deadline || "—",
        ];
      }),
      styles: { fontSize: 7, cellPadding: 4 },
      headStyles: { fillColor: PDF_COLORS.headerBg, textColor: [255, 255, 255], fontStyle: "bold", fontSize: 7 },
      alternateRowStyles: { fillColor: PDF_COLORS.stripBg },
      columnStyles: { 1: { halign: "right" }, 2: { halign: "right" }, 3: { halign: "right" } },
      margin: { left: 14, right: 14 },
    });
  }

  pdfFooter(doc);
  doc.save(`okane-professional-report-${stamp()}.pdf`);
}

/* ─── 3. Excel (CSV) — Transactions + Categories + Summaries ── */

export async function exportExcelReport(currency = "INR") {
  const s = sym(currency);
  const fmt = (n) => fmtAmt(s, n);
  const now = new Date();

  const { transactions } = await fetchAll();

  const totalIncome = transactions
    .filter((t) => t.type === "INCOME")
    .reduce((sum, t) => sum + Number(t.amount), 0);
  const totalExpense = transactions
    .filter((t) => t.type === "EXPENSE")
    .reduce((sum, t) => sum + Number(t.amount), 0);
  const netSavings = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? ((netSavings / totalIncome) * 100).toFixed(1) + "%" : "0.0%";

  // --- Sheet 1: Transactions ---
  const txHeaders = ["Date", "Title", "Type", "Category", "Payment Method", "Amount", "Description"];
  const txRows = [...transactions]
    .sort((a, b) => new Date(b.transactionDate) - new Date(a.transactionDate))
    .map((t) => [
      t.transactionDate,
      t.title,
      t.type,
      t.categoryName || "Uncategorized",
      t.paymentMethod || "—",
      fmt(t.amount),
      t.description || "",
    ]);

  // --- Sheet 2: Category breakdown ---
  const catMap = {};
  transactions.forEach((t) => {
    if (t.type !== "EXPENSE") return;
    const c = t.categoryName || "Uncategorized";
    catMap[c] = (catMap[c] || 0) + Number(t.amount);
  });
  const catHeaders = ["Category", "Total Spent", "Transaction Count", "% of Total"];
  const totalSpent = Object.values(catMap).reduce((a, b) => a + b, 0);
  const catRows = Object.entries(catMap)
    .sort((a, b) => b[1] - a[1])
    .map(([name, amount]) => {
      const count = transactions.filter(
        (t) => t.type === "EXPENSE" && (t.categoryName || "Uncategorized") === name
      ).length;
      const pct = totalSpent > 0 ? ((amount / totalSpent) * 100).toFixed(1) + "%" : "0.0%";
      return [name, fmt(amount), count, pct];
    });

  // --- Sheet 3: Monthly summaries ---
  const monthMap = {};
  transactions.forEach((t) => {
    const d = new Date(t.transactionDate);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    if (!monthMap[key]) monthMap[key] = { income: 0, expense: 0 };
    if (t.type === "INCOME") monthMap[key].income += Number(t.amount);
    if (t.type === "EXPENSE") monthMap[key].expense += Number(t.amount);
  });
  const summaryHeaders = ["Month", "Income", "Expenses", "Net Savings", "Savings Rate"];
  const summaryRows = Object.entries(monthMap)
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([month, { income, expense }]) => {
      const net = income - expense;
      const rate = income > 0 ? ((net / income) * 100).toFixed(1) + "%" : "0.0%";
      return [month, fmt(income), fmt(expense), fmt(net), rate];
    });

  const combined = [
    `OKANE — Excel Financial Report`,
    `Exported: ${now.toLocaleString()}`,
    ``,
    `=== REPORT OVERVIEW ===`,
    `Metric,Value`,
    `Total income,${fmt(totalIncome)}`,
    `Total expenses,${fmt(totalExpense)}`,
    `Net savings,${fmt(netSavings)}`,
    `Savings rate,${savingsRate}`,
    ``,
    `HOW TO READ THIS REPORT`,
    `Transactions is the detailed ledger. Category Breakdown ranks expense categories. Monthly Summaries show the trend in income, expenses, savings, and savings rate.`,
    ``,
    `=== TRANSACTIONS ===`,
    toCsv(txHeaders, txRows),
    ``,
    `=== CATEGORY BREAKDOWN ===`,
    toCsv(catHeaders, catRows),
    ``,
    `=== MONTHLY SUMMARIES ===`,
    toCsv(summaryHeaders, summaryRows),
  ].join("\r\n");

  downloadCsv(`okane-excel-report-${stamp()}.csv`, combined);
}

/* ─── 4. Monthly Report ─────────────────────────────────────── */

export async function exportMonthlyReport(currency = "INR") {
  const s = sym(currency);
  const fmt = (n) => fmtAmt(s, n);

  const { transactions, budgets } = await fetchAll();

  const now = new Date();
  const month = now.getMonth(); // 0-indexed
  const year = now.getFullYear();
  const monthName = MONTH_NAMES[month];

  const monthTx = transactions.filter((t) => {
    const d = new Date(t.transactionDate);
    return d.getMonth() === month && d.getFullYear() === year;
  });

  const income = monthTx
    .filter((t) => t.type === "INCOME")
    .reduce((sum, t) => sum + Number(t.amount), 0);
  const expense = monthTx
    .filter((t) => t.type === "EXPENSE")
    .reduce((sum, t) => sum + Number(t.amount), 0);
  const netSavings = income - expense;
  const savingsRate = income > 0 ? ((netSavings / income) * 100).toFixed(1) : "0.0";

  // Category breakdown for the month
  const catMap = {};
  monthTx
    .filter((t) => t.type === "EXPENSE")
    .forEach((t) => {
      const c = t.categoryName || "Uncategorized";
      catMap[c] = (catMap[c] || 0) + Number(t.amount);
    });

  const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();

  let y = pdfHeader(doc, `Monthly Report — ${monthName} ${year}`, "Income, expenses, savings & categories");

  // Summary block
  doc.setFillColor(...PDF_COLORS.stripBg);
  doc.roundedRect(14, y, W - 28, 66, 4, 4, "F");

  doc.setFontSize(8);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...PDF_COLORS.muted);
  doc.text(`${monthName.toUpperCase()} ${year} — AT A GLANCE`, 22, y + 12);

  const statW = (W - 28) / 4;
  const stats = [
    { label: "Total Income", value: fmt(income), color: PDF_COLORS.income },
    { label: "Total Expenses", value: fmt(expense), color: PDF_COLORS.expense },
    { label: "Net Savings", value: fmt(netSavings), color: netSavings >= 0 ? PDF_COLORS.income : PDF_COLORS.expense },
    { label: "Savings Rate", value: `${savingsRate}%`, color: PDF_COLORS.gold },
  ];

  stats.forEach((st, i) => {
    const x = 22 + i * statW;
    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...PDF_COLORS.muted);
    doc.text(st.label.toUpperCase(), x, y + 30);
    doc.setFontSize(13);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...st.color);
    doc.text(st.value, x, y + 48);
  });

  y += 80;

  // Transactions this month
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...PDF_COLORS.title);
  y = pdfSectionTitle(doc, `Transactions — ${monthName} ${year}`, `${monthTx.length} recorded movements`, y);

  autoTable(doc, {
    startY: y,
    head: [["Date", "Title", "Category", "Type", "Amount"]],
    body: [...monthTx]
      .sort((a, b) => new Date(b.transactionDate) - new Date(a.transactionDate))
      .map((t) => [
        t.transactionDate,
        t.title,
        t.categoryName || "Uncategorized",
        t.type,
        fmt(t.amount),
      ]),
    styles: { fontSize: 7.5, cellPadding: 4 },
    headStyles: { fillColor: PDF_COLORS.headerBg, textColor: [255, 255, 255], fontStyle: "bold", fontSize: 7.5 },
    alternateRowStyles: { fillColor: PDF_COLORS.stripBg },
    columnStyles: { 4: { halign: "right", fontStyle: "bold" } },
    margin: { left: 14, right: 14 },
  });

  y = doc.lastAutoTable.finalY + 16;

  // Category breakdown
  if (Object.keys(catMap).length > 0) {
    if (y > 660) { doc.addPage(); y = pdfHeader(doc, `Monthly Report — ${monthName} ${year}`, "Spending categories"); }
    y = pdfSectionTitle(doc, "Spending by Category", "Where this month’s expenses went", y);

    const catTotal = Object.values(catMap).reduce((a, b) => a + b, 0);
    autoTable(doc, {
      startY: y,
      head: [["Category", "Amount", "% of Expenses"]],
      body: Object.entries(catMap)
        .sort((a, b) => b[1] - a[1])
        .map(([name, amount]) => [
          name,
          fmt(amount),
          catTotal > 0 ? ((amount / catTotal) * 100).toFixed(1) + "%" : "0.0%",
        ]),
      styles: { fontSize: 8, cellPadding: 5 },
      headStyles: { fillColor: PDF_COLORS.headerBg, textColor: [255, 255, 255], fontStyle: "bold", fontSize: 8 },
      alternateRowStyles: { fillColor: PDF_COLORS.stripBg },
      columnStyles: { 1: { halign: "right" }, 2: { halign: "right" } },
      margin: { left: 14, right: 14 },
    });
  }

  // Budget status for the month
  const monthBudgets = budgets.filter(
    (b) => b.month === month + 1 && b.year === year
  );
  if (monthBudgets.length > 0) {
    y = doc.lastAutoTable.finalY + 16;
    if (y > 660) { doc.addPage(); y = pdfHeader(doc, `Monthly Report — ${monthName} ${year}`, "Budget status"); }
    y = pdfSectionTitle(doc, "Budget Status", "Planned versus actual spending", y);

    autoTable(doc, {
      startY: y,
      head: [["Budget", "Allocated", "Spent", "Remaining", "Usage"]],
      body: monthBudgets.map((b) => {
        const spent = transactions
          .filter(
            (t) =>
              t.type === "EXPENSE" &&
              new Date(t.transactionDate).getMonth() + 1 === b.month &&
              new Date(t.transactionDate).getFullYear() === b.year
          )
          .reduce((sum, t) => sum + Number(t.amount), 0);
        const remaining = Math.max(b.amount - spent, 0);
        const pct = b.amount > 0 ? ((spent / b.amount) * 100).toFixed(1) + "%" : "0.0%";
        return [b.name || `Budget #${b.budgetId}`, fmt(b.amount), fmt(spent), fmt(remaining), pct];
      }),
      styles: { fontSize: 8, cellPadding: 5 },
      headStyles: { fillColor: PDF_COLORS.headerBg, textColor: [255, 255, 255], fontStyle: "bold", fontSize: 8 },
      alternateRowStyles: { fillColor: PDF_COLORS.stripBg },
      columnStyles: { 1: { halign: "right" }, 2: { halign: "right" }, 3: { halign: "right" } },
      margin: { left: 14, right: 14 },
    });
  }

  pdfFooter(doc);
  doc.save(`okane-monthly-report-${year}-${String(month + 1).padStart(2, "0")}.pdf`);
}

/* ─── 5. Yearly Report ──────────────────────────────────────── */

export async function exportYearlyReport(currency = "INR") {
  const s = sym(currency);
  const fmt = (n) => fmtAmt(s, n);

  const { transactions, goals } = await fetchAll();

  const year = new Date().getFullYear();
  const yearTx = transactions.filter(
    (t) => new Date(t.transactionDate).getFullYear() === year
  );

  const totalIncome = yearTx.filter((t) => t.type === "INCOME").reduce((sum, t) => sum + Number(t.amount), 0);
  const totalExpense = yearTx.filter((t) => t.type === "EXPENSE").reduce((sum, t) => sum + Number(t.amount), 0);
  const netSavings = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? ((netSavings / totalIncome) * 100).toFixed(1) : "0.0";

  const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();

  let y = pdfHeader(doc, `Yearly Report — ${year}`, "Full-year financial summary");

  // Summary stats
  doc.setFillColor(...PDF_COLORS.stripBg);
  doc.roundedRect(14, y, W - 28, 66, 4, 4, "F");

  doc.setFontSize(8);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...PDF_COLORS.muted);
  doc.text(`${year} — ANNUAL SUMMARY`, 22, y + 12);

  const statW = (W - 28) / 4;
  [
    { label: "Annual Income", value: fmt(totalIncome), color: PDF_COLORS.income },
    { label: "Annual Expenses", value: fmt(totalExpense), color: PDF_COLORS.expense },
    { label: "Net Savings", value: fmt(netSavings), color: netSavings >= 0 ? PDF_COLORS.income : PDF_COLORS.expense },
    { label: "Savings Rate", value: `${savingsRate}%`, color: PDF_COLORS.gold },
  ].forEach((st, i) => {
    const x = 22 + i * statW;
    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...PDF_COLORS.muted);
    doc.text(st.label.toUpperCase(), x, y + 30);
    doc.setFontSize(13);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...st.color);
    doc.text(st.value, x, y + 48);
  });

  y += 80;

  // Monthly breakdown table
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...PDF_COLORS.title);
  y = pdfSectionTitle(doc, "Month-by-Month Breakdown", "Income, expenses, and savings rate", y);

  const monthlyRows = MONTH_NAMES.map((name, i) => {
    const m = i + 1;
    const mIncome = yearTx.filter((t) => t.type === "INCOME" && new Date(t.transactionDate).getMonth() + 1 === m).reduce((sum, t) => sum + Number(t.amount), 0);
    const mExpense = yearTx.filter((t) => t.type === "EXPENSE" && new Date(t.transactionDate).getMonth() + 1 === m).reduce((sum, t) => sum + Number(t.amount), 0);
    const mNet = mIncome - mExpense;
    const mRate = mIncome > 0 ? ((mNet / mIncome) * 100).toFixed(1) + "%" : "—";
    return [name, fmt(mIncome), fmt(mExpense), fmt(mNet), mRate];
  });

  autoTable(doc, {
    startY: y,
    head: [["Month", "Income", "Expenses", "Net Savings", "Savings Rate"]],
    body: monthlyRows,
    styles: { fontSize: 8, cellPadding: 5 },
    headStyles: { fillColor: PDF_COLORS.headerBg, textColor: [255, 255, 255], fontStyle: "bold", fontSize: 8 },
    alternateRowStyles: { fillColor: PDF_COLORS.stripBg },
    columnStyles: {
      1: { halign: "right" },
      2: { halign: "right" },
      3: { halign: "right" },
      4: { halign: "right" },
    },
    margin: { left: 14, right: 14 },
    foot: [["TOTAL", fmt(totalIncome), fmt(totalExpense), fmt(netSavings), `${savingsRate}%`]],
    footStyles: {
      fillColor: PDF_COLORS.headerBg,
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 8,
      halign: "right",
    },
  });

  y = doc.lastAutoTable.finalY + 16;

  // Top categories for the year
  const catMap = {};
  yearTx.filter((t) => t.type === "EXPENSE").forEach((t) => {
    const c = t.categoryName || "Uncategorized";
    catMap[c] = (catMap[c] || 0) + Number(t.amount);
  });

  if (Object.keys(catMap).length > 0) {
    if (y > 640) { doc.addPage(); y = pdfHeader(doc, `Yearly Report — ${year}`, "Top spending categories"); }
    y = pdfSectionTitle(doc, "Top Spending Categories", "Largest annual expense areas", y);

    autoTable(doc, {
      startY: y,
      head: [["Category", "Amount", "% of Annual Expenses"]],
      body: Object.entries(catMap)
        .sort((a, b) => b[1] - a[1])
        .map(([name, amount]) => [
          name,
          fmt(amount),
          totalExpense > 0 ? ((amount / totalExpense) * 100).toFixed(1) + "%" : "0.0%",
        ]),
      styles: { fontSize: 8, cellPadding: 5 },
      headStyles: { fillColor: PDF_COLORS.headerBg, textColor: [255, 255, 255], fontStyle: "bold", fontSize: 8 },
      alternateRowStyles: { fillColor: PDF_COLORS.stripBg },
      columnStyles: { 1: { halign: "right" }, 2: { halign: "right" } },
      margin: { left: 14, right: 14 },
    });
  }

  // Goals progress
  if (goals.length > 0) {
    y = doc.lastAutoTable.finalY + 16;
    if (y > 640) { doc.addPage(); y = pdfHeader(doc, `Yearly Report — ${year}`, "Savings goals"); }
    y = pdfSectionTitle(doc, "Savings Goals Progress", "Progress toward your targets", y);

    autoTable(doc, {
      startY: y,
      head: [["Goal", "Target", "Saved", "Progress", "Deadline", "Status"]],
      body: goals.map((g) => {
        const pct = g.targetAmount > 0 ? (g.currentAmount / g.targetAmount) * 100 : 0;
        const status = pct >= 100 ? "✓ Reached" : pct >= 75 ? "Almost there" : "In Progress";
        return [
          g.goalName,
          fmt(g.targetAmount),
          fmt(g.currentAmount),
          pct.toFixed(1) + "%",
          g.deadline || "—",
          status,
        ];
      }),
      styles: { fontSize: 8, cellPadding: 5 },
      headStyles: { fillColor: PDF_COLORS.headerBg, textColor: [255, 255, 255], fontStyle: "bold", fontSize: 8 },
      alternateRowStyles: { fillColor: PDF_COLORS.stripBg },
      columnStyles: { 1: { halign: "right" }, 2: { halign: "right" } },
      margin: { left: 14, right: 14 },
    });
  }

  pdfFooter(doc);
  doc.save(`okane-yearly-report-${year}.pdf`);
}

/* ─── 6. Budget Report ──────────────────────────────────────── */

export async function exportBudgetReport(currency = "INR") {
  const s = sym(currency);
  const fmt = (n) => fmtAmt(s, n);

  const { transactions, budgets } = await fetchAll();

  const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth();

  // Overall budget metrics
  const totalAllocated = budgets.reduce((sum, b) => sum + Number(b.amount || 0), 0);
  const budgetRows = budgets.map((b) => {
    const spent = transactions
      .filter(
        (t) =>
          t.type === "EXPENSE" &&
          new Date(t.transactionDate).getMonth() + 1 === b.month &&
          new Date(t.transactionDate).getFullYear() === b.year
      )
      .reduce((sum, t) => sum + Number(t.amount), 0);
    return { ...b, spent, remaining: Math.max(b.amount - spent, 0), pct: b.amount > 0 ? (spent / b.amount) * 100 : 0 };
  });

  const totalSpent = budgetRows.reduce((sum, b) => sum + b.spent, 0);
  const totalRemaining = Math.max(totalAllocated - totalSpent, 0);
  const overallUsage = totalAllocated > 0 ? ((totalSpent / totalAllocated) * 100).toFixed(1) : "0.0";

  let y = pdfHeader(doc, "Budget Report", "Budget vs actual spending analysis");

  // Summary
  doc.setFillColor(...PDF_COLORS.stripBg);
  doc.roundedRect(14, y, W - 28, 66, 4, 4, "F");

  doc.setFontSize(8);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...PDF_COLORS.muted);
  doc.text("BUDGET OVERVIEW", 22, y + 12);

  const statW = (W - 28) / 4;
  [
    { label: "Total Allocated", value: fmt(totalAllocated), color: PDF_COLORS.title },
    { label: "Total Spent", value: fmt(totalSpent), color: PDF_COLORS.expense },
    { label: "Remaining", value: fmt(totalRemaining), color: PDF_COLORS.income },
    { label: "Overall Usage", value: `${overallUsage}%`, color: Number(overallUsage) >= 90 ? PDF_COLORS.expense : PDF_COLORS.gold },
  ].forEach((st, i) => {
    const x = 22 + i * statW;
    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...PDF_COLORS.muted);
    doc.text(st.label.toUpperCase(), x, y + 30);
    doc.setFontSize(13);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...st.color);
    doc.text(st.value, x, y + 48);
  });

  y += 80;

  // Budget vs Actual table
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...PDF_COLORS.title);
  y = pdfSectionTitle(doc, "Budget vs Actual — All Budgets", "Planned spending compared with actuals", y);

  autoTable(doc, {
    startY: y,
    head: [["Budget", "Period", "Allocated", "Spent", "Remaining", "Usage %", "Status"]],
    body: budgetRows.map((b) => {
      const period = b.month && b.year ? `${MONTH_NAMES[(b.month || 1) - 1]} ${b.year}` : "—";
      const status = b.pct >= 100 ? "Over Budget" : b.pct >= 80 ? "Near Limit" : "On Track";
      return [
        b.name || `Budget #${b.budgetId}`,
        period,
        fmt(b.amount),
        fmt(b.spent),
        fmt(b.remaining),
        b.pct.toFixed(1) + "%",
        status,
      ];
    }),
    styles: { fontSize: 7.5, cellPadding: 4 },
    headStyles: { fillColor: PDF_COLORS.headerBg, textColor: [255, 255, 255], fontStyle: "bold", fontSize: 7.5 },
    alternateRowStyles: { fillColor: PDF_COLORS.stripBg },
    columnStyles: {
      2: { halign: "right" },
      3: { halign: "right" },
      4: { halign: "right" },
      5: { halign: "right" },
    },
    didParseCell(data) {
      if (data.section === "body" && data.column.index === 6) {
        const val = data.cell.raw;
        if (val === "Over Budget") data.cell.styles.textColor = [217, 83, 79];
        else if (val === "Near Limit") data.cell.styles.textColor = [212, 160, 23];
        else data.cell.styles.textColor = [44, 74, 62];
      }
    },
    margin: { left: 14, right: 14 },
  });

  y = doc.lastAutoTable.finalY + 16;

  // Current month detailed breakdown
  const now = new Date();
  const curMonth = now.getMonth() + 1;
  const curYear = now.getFullYear();
  const curBudgets = budgetRows.filter((b) => b.month === curMonth && b.year === curYear);

  if (curBudgets.length > 0) {
    if (y > 660) { doc.addPage(); y = pdfHeader(doc, "Budget Report", "Current month detail"); }
    y = pdfSectionTitle(doc, `Current Month Detail — ${MONTH_NAMES[curMonth - 1]} ${curYear}`, "Current period usage", y);

    autoTable(doc, {
      startY: y,
      head: [["Budget", "Allocated", "Spent", "Remaining", "Usage %"]],
      body: curBudgets.map((b) => [
        b.name || `Budget #${b.budgetId}`,
        fmt(b.amount),
        fmt(b.spent),
        fmt(b.remaining),
        b.pct.toFixed(1) + "%",
      ]),
      styles: { fontSize: 8.5, cellPadding: 6 },
      headStyles: { fillColor: PDF_COLORS.headerBg, textColor: [255, 255, 255], fontStyle: "bold", fontSize: 8.5 },
      alternateRowStyles: { fillColor: PDF_COLORS.stripBg },
      columnStyles: {
        1: { halign: "right" },
        2: { halign: "right" },
        3: { halign: "right" },
        4: { halign: "right" },
      },
      margin: { left: 14, right: 14 },
    });
  }

  pdfFooter(doc);
  doc.save(`okane-budget-report-${stamp()}.pdf`);
}

/* ─── Legacy export (kept for backward compat) ──────────────── */
export async function exportReport(currency = "INR") {
  return exportCsvReport(currency);
}

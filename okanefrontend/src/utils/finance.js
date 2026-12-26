// Shared formatting, date parsing, preference, and live-refresh helpers for Okane

const CURRENCY_SYMBOLS = {
  INR: "₹",
  USD: "$",
  EUR: "€",
  GBP: "£",
  JPY: "¥",
};

export const DATA_CHANGED_EVENT = "okane:data-changed";
export const NOTIFICATIONS_REFRESH_EVENT = "okane:notifications-refresh";
export const PREFS_CHANGED_EVENT = "okane:prefs-changed";

export function emitDataChanged() {
  window.dispatchEvent(new Event(DATA_CHANGED_EVENT));
  window.dispatchEvent(new Event(NOTIFICATIONS_REFRESH_EVENT));
}

export function emitPrefsChanged() {
  window.dispatchEvent(new Event(PREFS_CHANGED_EVENT));
}

export function getCurrencySymbol(currency) {
  return CURRENCY_SYMBOLS[currency] || "₹";
}

export function parseLocalDate(value) {
  if (!value) return new Date(NaN);
  if (value instanceof Date) return value;
  const s = String(value).slice(0, 10);
  const parts = s.split("-").map(Number);
  if (parts.length === 3 && parts.every((n) => !Number.isNaN(n))) {
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }
  return new Date(value);
}

export function toDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getStoredPrefs(key, defaults = {}) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return { ...defaults };
    return { ...defaults, ...JSON.parse(raw) };
  } catch {
    return { ...defaults };
  }
}

export function setStoredPrefs(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    emitPrefsChanged();
  } catch {
    // ignore storage quota errors
  }
}

export function formatCurrency(currency, amount, decimals = 2) {
  const sym = getCurrencySymbol(currency);
  const fp = getStoredPrefs("okane_financial_prefs", { numberFormat: "en-IN" });
  const locale = fp.numberFormat || "en-IN";
  const num = Number(amount || 0);
  return `${sym}${num.toLocaleString(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function formatShortCurrency(currency, amount) {
  const sym = getCurrencySymbol(currency);
  const num = Number(amount || 0);
  const abs = Math.abs(num);
  const sign = num < 0 ? "−" : "";
  const fp = getStoredPrefs("okane_financial_prefs", { numberFormat: "en-IN", roundOffDisplay: true });

  if (fp.roundOffDisplay === false) {
    return `${sign}${formatCurrency(currency, abs, 0)}`;
  }

  if (fp.numberFormat === "en-US") {
    if (abs >= 1e9) return `${sign}${sym}${(abs / 1e9).toFixed(1)}B`;
    if (abs >= 1e6) return `${sign}${sym}${(abs / 1e6).toFixed(1)}M`;
    if (abs >= 1e3) return `${sign}${sym}${(abs / 1e3).toFixed(1)}k`;
  } else {
    if (abs >= 1e7) return `${sign}${sym}${(abs / 1e7).toFixed(1)}Cr`;
    if (abs >= 1e5) return `${sign}${sym}${(abs / 1e5).toFixed(1)}L`;
    if (abs >= 1e3) return `${sign}${sym}${(abs / 1e3).toFixed(1)}k`;
  }
  return `${sign}${formatCurrency(currency, abs, 0)}`;
}

export function resolveTheme(themePreference) {
  const pref = themePreference || localStorage.getItem("theme") || "light";
  if (pref === "system") {
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }
  return pref === "dark" ? "dark" : "light";
}

export function applyTheme(themePreference) {
  const resolved = resolveTheme(themePreference);
  if (resolved === "dark") {
    document.documentElement.setAttribute("data-theme", "dark");
  } else {
    document.documentElement.removeAttribute("data-theme");
  }
  return resolved;
}

export function getDefaultDashboardPrefs() {
  return getStoredPrefs("okane_dashboard_prefs", {
    showBalance: true,
    showIncome: true,
    showExpenses: true,
    showSavings: true,
    showRecentTransactions: true,
    showBudgets: true,
    showGoals: true,
    showSpendingInsights: true,
    defaultDashboardPeriod: "This Month",
    defaultChart: "Expense Trend",
    recentTransactionsCount: 6,
  });
}

export function getDefaultExpensePrefs() {
  return getStoredPrefs("okane_expense_prefs", {
    defaultExpenseCategory: "",
    defaultPaymentMethod: "UPI",
    defaultTransactionType: "EXPENSE",
    automaticCategorization: true,
    showCategoryIcons: true,
    rememberLastCategory: true,
  });
}

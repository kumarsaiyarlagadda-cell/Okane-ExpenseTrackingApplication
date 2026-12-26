import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { DollarSign, Save, CheckCircle, XCircle } from "lucide-react";
import API from "../../api";
import { emitPrefsChanged, getStoredPrefs, setStoredPrefs } from "../../utils/finance";
import "./Transactions.css";

const CURRENCIES = [
  { value: "INR", label: "₹ INR — Indian Rupee" },
  { value: "USD", label: "$ USD — US Dollar" },
  { value: "EUR", label: "€ EUR — Euro" },
  { value: "GBP", label: "£ GBP — British Pound" },
  { value: "JPY", label: "¥ JPY — Japanese Yen" },
];

function AlertBox({ msg, type }) {
  return (
    <div className={`alert-banner ${type}`} style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "16px", marginBottom: 0 }}>
      {type === "error" ? <XCircle size={15} /> : <CheckCircle size={15} />}
      {msg}
    </div>
  );
}

export default function FinancialPreferences() {
  const { user, fetchUser } = useOutletContext();
  const [categories, setCategories] = useState([]);

  const saved = getStoredPrefs("okane_financial_prefs", {
    budgetStartDate: "1st",
    defaultTransactionType: "EXPENSE",
    defaultExpenseCategory: "",
    defaultIncomeCategory: "",
    numberFormat: "en-IN",
    roundOffDisplay: true,
  });

  const [prefs, setPrefs] = useState({
    currency: user?.currency || "INR",
    monthlyIncome: user?.monthlyIncome ?? 0,
    monthlyBudget: user?.monthlyBudget ?? 0,
    budgetStartDate: saved.budgetStartDate,
    defaultTransactionType: saved.defaultTransactionType,
    defaultExpenseCategory: saved.defaultExpenseCategory,
    defaultIncomeCategory: saved.defaultIncomeCategory,
    numberFormat: saved.numberFormat,
    roundOffDisplay: saved.roundOffDisplay,
  });

  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    API.get("/categories")
      .then((res) => setCategories(res.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!user) return;
    setPrefs((prev) => ({
      ...prev,
      currency: user.currency || prev.currency,
      monthlyIncome: user.monthlyIncome ?? prev.monthlyIncome,
      monthlyBudget: user.monthlyBudget ?? prev.monthlyBudget,
    }));
  }, [user]);

  const handleSave = async () => {
    setSaving(true);
    setSuccess("");
    setError("");
    try {
      await API.put("/users/profile", {
        currency: prefs.currency,
        monthlyIncome: Number(prefs.monthlyIncome || 0),
        monthlyBudget: Number(prefs.monthlyBudget || 0),
      });
      setStoredPrefs("okane_financial_prefs", {
        budgetStartDate: prefs.budgetStartDate,
        defaultTransactionType: prefs.defaultTransactionType,
        defaultExpenseCategory: prefs.defaultExpenseCategory,
        defaultIncomeCategory: prefs.defaultIncomeCategory,
        numberFormat: prefs.numberFormat,
        roundOffDisplay: prefs.roundOffDisplay,
      });
      emitPrefsChanged();
      setSuccess("Financial preferences saved.");
      await fetchUser();
    } catch (err) {
      setError(err.response?.data?.error || "Save failed. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const expenseCats = categories.filter((c) => c.type === "EXPENSE");
  const incomeCats = categories.filter((c) => c.type === "INCOME");

  return (
    <div style={{ maxWidth: "780px" }}>
      <div className="settings-card">
        <div className="settings-card-head">
          <div className="settings-card-head-left">
            <div className="settings-card-icon">
              <DollarSign size={18} />
            </div>
            <div>
              <div className="settings-kicker">Finance</div>
              <div className="settings-title">Financial Preferences</div>
            </div>
          </div>
        </div>

        <div className="settings-grid-2">
          <div className="input-group">
            <label>Preferred Currency</label>
            <select value={prefs.currency} onChange={(e) => setPrefs({ ...prefs, currency: e.target.value })}>
              {CURRENCIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </div>

          <div className="input-group">
            <label>Monthly Income</label>
            <input
              type="number"
              min="0"
              value={prefs.monthlyIncome}
              onChange={(e) => setPrefs({ ...prefs, monthlyIncome: e.target.value })}
              placeholder="0"
            />
          </div>

          <div className="input-group">
            <label>Monthly Budget</label>
            <input
              type="number"
              min="0"
              value={prefs.monthlyBudget}
              onChange={(e) => setPrefs({ ...prefs, monthlyBudget: e.target.value })}
              placeholder="0"
            />
          </div>

          <div className="input-group">
            <label>Budget Start Date</label>
            <select value={prefs.budgetStartDate} onChange={(e) => setPrefs({ ...prefs, budgetStartDate: e.target.value })}>
              <option value="1st">1st of month</option>
              <option value="15th">15th of month</option>
            </select>
          </div>

          <div className="input-group">
            <label>Default Transaction Type</label>
            <select value={prefs.defaultTransactionType} onChange={(e) => setPrefs({ ...prefs, defaultTransactionType: e.target.value })}>
              <option value="EXPENSE">Expense</option>
              <option value="INCOME">Income</option>
            </select>
          </div>

          <div className="input-group">
            <label>Number Format</label>
            <select value={prefs.numberFormat} onChange={(e) => setPrefs({ ...prefs, numberFormat: e.target.value })}>
              <option value="en-IN">Indian (1,00,000)</option>
              <option value="en-US">Western (100,000)</option>
            </select>
          </div>

          <div className="input-group">
            <label>Default Expense Category</label>
            <select value={prefs.defaultExpenseCategory} onChange={(e) => setPrefs({ ...prefs, defaultExpenseCategory: e.target.value })}>
              <option value="">Use last selected</option>
              {expenseCats.map((c) => <option key={c.categoryId} value={c.categoryName}>{c.categoryName}</option>)}
            </select>
          </div>

          <div className="input-group">
            <label>Default Income Category</label>
            <select value={prefs.defaultIncomeCategory} onChange={(e) => setPrefs({ ...prefs, defaultIncomeCategory: e.target.value })}>
              <option value="">Use last selected</option>
              {incomeCats.map((c) => <option key={c.categoryId} value={c.categoryName}>{c.categoryName}</option>)}
            </select>
          </div>
        </div>

        <label className="settings-check-row" style={{ marginTop: "8px" }}>
          <input
            type="checkbox"
            checked={Boolean(prefs.roundOffDisplay)}
            onChange={(e) => setPrefs({ ...prefs, roundOffDisplay: e.target.checked })}
          />
          <span>Compact summary figures (show <strong>₹1.0L</strong> instead of <strong>₹1,00,000</strong>)</span>
        </label>

        {error && <AlertBox msg={error} type="error" />}
        {success && <AlertBox msg={success} type="success" />}

        <button
          type="button"
          className="btn-primary"
          onClick={handleSave}
          disabled={saving}
          style={{ display: "inline-flex", alignItems: "center", gap: "8px", marginTop: "18px" }}
        >
          <Save size={14} />
          {saving ? "Saving…" : "Save Preferences"}
        </button>
      </div>
    </div>
  );
}

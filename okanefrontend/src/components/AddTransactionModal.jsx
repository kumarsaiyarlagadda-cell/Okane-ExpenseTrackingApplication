import { useEffect, useState } from "react";
import { X } from "lucide-react";
import API from "../api";
import { emitDataChanged, getDefaultExpensePrefs } from "./../utils/finance";
import "./AddTransactionModal.css";

const PAYMENT_METHODS = [
  { value: "UPI", label: "UPI / QR" },
  { value: "CREDIT_CARD", label: "Credit Card" },
  { value: "DEBIT_CARD", label: "Debit Card" },
  { value: "BANK_TRANSFER", label: "Bank Transfer" },
  { value: "CASH", label: "Cash" },
  { value: "WALLET", label: "Digital Wallet" },
];

function AddTransactionModal({ isOpen, onClose, onSuccess, defaultType = "EXPENSE" }) {
  const [categories, setCategories] = useState([]);
  const [formData, setFormData] = useState({
    title: "",
    amount: "",
    type: defaultType,
    categoryId: "",
    paymentMethod: "UPI",
    description: "",
    transactionDate: new Date().toISOString().split("T")[0],
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setError("");
    const prefs = getDefaultExpensePrefs();
    const initialPm = prefs.defaultPaymentMethod || "UPI";
    setFormData({
      title: "",
      amount: "",
      type: defaultType,
      categoryId: "",
      paymentMethod: initialPm,
      description: "",
      transactionDate: new Date().toISOString().split("T")[0],
    });
    API.get("/categories")
      .then((r) => {
        const cats = r.data || [];
        setCategories(cats);
        const typeCats = cats.filter((c) => c.type === defaultType);
        const lastCatId = localStorage.getItem(`okane_last_cat_${defaultType}`);
        const preferredName = defaultType === "EXPENSE" ? prefs.defaultExpenseCategory : "";
        const match =
          (prefs.rememberLastCategory && typeCats.find((c) => String(c.categoryId) === String(lastCatId))) ||
          (preferredName && typeCats.find((c) => c.categoryName === preferredName)) ||
          typeCats[0];
        if (match) {
          setFormData((f) => ({ ...f, categoryId: match.categoryId }));
        }
      })
      .catch(() => setError("Could not load categories."));
  }, [isOpen, defaultType]);

  const handleTypeChange = (newType) => {
    const first = categories.find((c) => c.type === newType);
    setFormData((f) => ({ ...f, type: newType, categoryId: first?.categoryId ?? "" }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (!formData.title || !formData.amount || !formData.categoryId || !formData.transactionDate) {
      setError("Please fill in all required fields.");
      return;
    }
    if (Number(formData.amount) <= 0) {
      setError("Transaction amount must be greater than zero.");
      return;
    }
    try {
      setSaving(true);
      await API.post("/transactions", {
        ...formData,
        amount: Number(formData.amount),
        categoryId: Number(formData.categoryId),
      });
      localStorage.setItem(`okane_last_cat_${formData.type}`, String(formData.categoryId));
      emitDataChanged();
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to save transaction.");
    } finally {
      setSaving(false);
    }
  };

  const handleBackdrop = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  if (!isOpen) return null;

  const filteredCats = categories.filter((c) => c.type === formData.type);

  return (
    <div className="atm-overlay" onMouseDown={handleBackdrop}>
      <div className="atm-modal" role="dialog" aria-modal="true" aria-label="Add Transaction">
        <div className="atm-header">
          <div>
            <div className="atm-header-label">Finance</div>
            <h2 className="atm-header-title">New Transaction</h2>
          </div>
          <button className="atm-close" onClick={onClose} type="button" aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="atm-type-toggle">
          <button
            type="button"
            className={`atm-type-btn${formData.type === "EXPENSE" ? " active expense" : ""}`}
            onClick={() => handleTypeChange("EXPENSE")}
          >
            Expense
          </button>
          <button
            type="button"
            className={`atm-type-btn${formData.type === "INCOME" ? " active income" : ""}`}
            onClick={() => handleTypeChange("INCOME")}
          >
            Income
          </button>
        </div>

        <form onSubmit={handleSubmit} className="atm-form">
          <div className="atm-row">
            <div className="atm-field">
              <label>Title</label>
              <input
                type="text"
                placeholder="e.g. Grocery run"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                autoFocus
                required
              />
            </div>
            <div className="atm-field atm-field-sm">
              <label>Amount</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                placeholder="0.00"
                value={formData.amount}
                onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="atm-row">
            <div className="atm-field">
              <label>Category</label>
              <select
                value={formData.categoryId}
                onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                required
              >
                <option value="">Select category</option>
                {filteredCats.map((c) => (
                  <option key={c.categoryId} value={c.categoryId}>
                    {c.categoryName}
                  </option>
                ))}
              </select>
            </div>
            <div className="atm-field atm-field-sm">
              <label>Payment Method</label>
              <select
                value={formData.paymentMethod}
                onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm.value} value={pm.value}>
                    {pm.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="atm-field">
            <label>Date</label>
            <input
              type="date"
              value={formData.transactionDate}
              onChange={(e) => setFormData({ ...formData, transactionDate: e.target.value })}
              required
            />
          </div>

          <div className="atm-field">
            <label>Notes <span className="atm-optional">(optional)</span></label>
            <textarea
              placeholder="Add any extra details…"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={2}
            />
          </div>

          {error && <div className="atm-error">{error}</div>}

          <div className="atm-actions">
            <button type="button" className="atm-btn-cancel" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className={`atm-btn-save ${formData.type === "INCOME" ? "income" : "expense"}`}
              disabled={saving}
            >
              {saving ? "Saving…" : `Save ${formData.type === "INCOME" ? "Income" : "Expense"}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddTransactionModal;

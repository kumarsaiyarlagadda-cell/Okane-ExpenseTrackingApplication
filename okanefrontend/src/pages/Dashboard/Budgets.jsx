import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { Plus, Edit2, Trash2, CreditCard, CheckCircle, TrendingUp } from "lucide-react";
import API from "../../api";
import { DATA_CHANGED_EVENT, emitDataChanged, parseLocalDate } from "../../utils/finance";
import "./Transactions.css";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

function Budgets() {
  const { user } = useOutletContext();
  const [budgets, setBudgets] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [formData, setFormData] = useState({
    amount: "",
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
  });

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteId, setDeleteId] = useState(null);

  const sym = user?.currency === "USD" ? "$" : user?.currency === "EUR" ? "€" : user?.currency === "GBP" ? "£" : user?.currency === "JPY" ? "¥" : "₹";
  const formatCurrency = (amount) =>
    `${sym}${Number(amount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const loadData = async () => {
    try {
      setLoading(true);
      const [budgetsRes, txRes] = await Promise.all([
        API.get("/budgets"),
        API.get("/transactions"),
      ]);
      setBudgets(budgetsRes.data || []);
      setTransactions(txRes.data || []);
    } catch {
      setError("Failed to fetch budget metrics.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const onData = () => loadData();
    window.addEventListener(DATA_CHANGED_EVENT, onData);
    return () => window.removeEventListener(DATA_CHANGED_EVENT, onData);
  }, []);

  const getActualExpenseForMonth = (m, y) => {
    return transactions
      .filter((t) => {
        if (t.type !== "EXPENSE") return false;
        const d = parseLocalDate(t.transactionDate);
        return (d.getMonth() + 1) === m && d.getFullYear() === y;
      })
      .reduce((sum, t) => sum + Number(t.amount || 0), 0);
  };

  const handleOpenAdd = () => {
    setEditId(null);
    setFormData({
      amount: "",
      month: new Date().getMonth() + 1,
      year: new Date().getFullYear(),
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (b) => {
    setEditId(b.budgetId);
    setFormData({
      amount: b.amount,
      month: b.month,
      year: b.year,
    });
    setIsModalOpen(true);
  };

  const handleOpenDelete = (id) => {
    setDeleteId(id);
    setIsDeleteModalOpen(true);
  };

  const handleModalSubmit = async (e) => {
    e.preventDefault();
    setError(""); setSuccess("");

    if (!formData.amount || !formData.month || !formData.year) {
      setError("Please fill in all fields.");
      return;
    }
    if (Number(formData.amount) <= 0) {
      setError("Budget amount must be greater than zero.");
      return;
    }

    try {
      const payload = {
        amount: Number(formData.amount),
        month: Number(formData.month),
        year: Number(formData.year),
      };
      if (editId) {
        await API.put(`/budgets/${editId}`, payload);
        setSuccess("Budget updated successfully.");
      } else {
        await API.post("/budgets", payload);
        setSuccess("Budget configured successfully.");
      }
      setIsModalOpen(false);
      emitDataChanged();
      loadData();
    } catch (err) {
      setError(err.response?.data?.error || "Operation failed.");
    }
  };

  const handleDeleteSubmit = async () => {
    try {
      await API.delete(`/budgets/${deleteId}`);
      setSuccess("Budget deleted successfully.");
      setIsDeleteModalOpen(false);
      emitDataChanged();
      loadData();
    } catch {
      setError("Delete failed.");
    }
  };

  // Summary stats for active month
  const currentMonth = new Date().getMonth() + 1;
  const currentYear = new Date().getFullYear();
  const currentBudget = budgets.find(b => b.month === currentMonth && b.year === currentYear);
  const currentSpent = currentBudget ? getActualExpenseForMonth(currentMonth, currentYear) : 0;
  const currentRemaining = currentBudget ? currentBudget.amount - currentSpent : 0;

  return (
    <div>
      {/* ── Summary Cards ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "16px", marginBottom: "20px" }}>
        <div className="stat-card">
          <div className="stat-card-label">Current Month Budget</div>
          <div className="stat-card-value" style={{ fontSize: "24px" }}>
            {currentBudget ? formatCurrency(currentBudget.amount) : "Not Configured"}
          </div>
          <span className="stat-card-badge neutral"><CreditCard size={10} />{MONTH_NAMES[currentMonth - 1]} {currentYear}</span>
        </div>

        <div className="stat-card">
          <div className="stat-card-label">Current Month Spent</div>
          <div className="stat-card-value" style={{ fontSize: "24px", color: currentBudget && currentSpent > currentBudget.amount ? "var(--color-expense)" : "var(--text-primary)" }}>
            {formatCurrency(currentSpent)}
          </div>
          <span className={`stat-card-badge ${currentBudget && currentSpent > currentBudget.amount ? "down" : "up"}`}>
            <TrendingUp size={10} />
            {currentBudget && currentBudget.amount > 0 ? `${((currentSpent / currentBudget.amount) * 100).toFixed(0)}% of limit` : "Tracked"}
          </span>
        </div>

        <div className="stat-card">
          <div className="stat-card-label">Budget Remaining</div>
          <div className="stat-card-value" style={{ fontSize: "24px", color: currentRemaining < 0 ? "var(--color-expense)" : "var(--color-income)" }}>
            {currentRemaining < 0 ? "−" : ""}{formatCurrency(Math.abs(currentRemaining))}
          </div>
          <span className={`stat-card-badge ${currentRemaining < 0 ? "down" : "up"}`}>
            <CheckCircle size={10} />{currentRemaining < 0 ? "Exceeded" : "Available"}
          </span>
        </div>
      </div>

      {/* ── Main Budget Table Card ── */}
      <div className="table-card">
        <div className="actions-header">
          <div>
            <span style={{ fontSize: "14px", color: "var(--text-secondary)" }}>
              Set monthly spending targets and monitor your consumption limit.
            </span>
          </div>
          <button onClick={handleOpenAdd} className="action-btn">
            <Plus size={16} />
            <span>Set Target Budget</span>
          </button>
        </div>

        {error && <div className="alert-banner error">{error}</div>}
        {success && <div className="alert-banner success">{success}</div>}

        <div className="table-responsive">
          <table className="finance-table">
            <thead>
              <tr>
                <th>Month / Year</th>
                <th>Budget Limit</th>
                <th>Actual Spent</th>
                <th>Remaining</th>
                <th>Progress Status</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {budgets.length > 0 ? (
                budgets.map((b) => {
                  const actual = getActualExpenseForMonth(b.month, b.year);
                  const remaining = b.amount - actual;
                  const progress = b.amount > 0 ? (actual / b.amount) * 100 : 0;
                  const isOver = actual > b.amount;
                  const isWarn = progress >= 80 && !isOver;

                  return (
                    <tr key={b.budgetId}>
                      <td style={{ fontWeight: "600" }}>{MONTH_NAMES[b.month - 1]} {b.year}</td>
                      <td style={{ fontWeight: "700" }}>{formatCurrency(b.amount)}</td>
                      <td>{formatCurrency(actual)}</td>
                      <td style={{ color: remaining < 0 ? "var(--color-expense)" : "var(--color-income)", fontWeight: "600" }}>
                        {remaining < 0 ? "−" : ""}{formatCurrency(Math.abs(remaining))}
                      </td>
                      <td style={{ minWidth: "220px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                          <div className="progress-bar-bg" style={{ flexGrow: 1 }}>
                            <div
                              className={`progress-bar-fill ${isOver ? 'warning' : isWarn ? 'normal' : 'savings'}`}
                              style={{ width: `${Math.min(progress, 100)}%` }}
                            />
                          </div>
                          <span style={{ fontSize: "12px", fontWeight: "700", color: isOver ? "var(--color-expense)" : isWarn ? "var(--brand-gold)" : "var(--color-income)" }}>
                            {progress.toFixed(0)}%
                          </span>
                        </div>
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <div className="table-actions" style={{ justifyContent: "flex-end" }}>
                          <button onClick={() => handleOpenEdit(b)} className="icon-action-btn edit" title="Edit">
                            <Edit2 size={15} />
                          </button>
                          <button onClick={() => handleOpenDelete(b.budgetId)} className="icon-action-btn delete" title="Delete">
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="6" className="no-data">
                    {loading ? "Loading budgets..." : "No target budgets configured yet."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Add/Edit Modal */}
        {isModalOpen && (
          <div className="modal-overlay">
            <div className="modal-content">
              <div className="modal-header">
                <h3>{editId ? "Update Target Budget" : "New Target Budget"}</h3>
              </div>
              <form onSubmit={handleModalSubmit}>
                <div className="input-group">
                  <label>Budget Limit Amount</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    placeholder="e.g. 50000"
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                    required
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                  <div className="input-group">
                    <label>Month</label>
                    <select
                      value={formData.month}
                      onChange={(e) => setFormData({ ...formData, month: Number(e.target.value) })}
                      required
                    >
                      {MONTH_NAMES.map((name, index) => (
                        <option key={index + 1} value={index + 1}>
                          {name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="input-group">
                    <label>Year</label>
                    <input
                      type="number"
                      min="2000"
                      value={formData.year}
                      onChange={(e) => setFormData({ ...formData, year: Number(e.target.value) })}
                      required
                    />
                  </div>
                </div>

                <div className="modal-buttons">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary">
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary">
                    Save Budget
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Delete Modal */}
        {isDeleteModalOpen && (
          <div className="modal-overlay">
            <div className="modal-content" style={{ maxWidth: "420px" }}>
              <div className="modal-header">
                <h3>Delete Budget Settings</h3>
              </div>
              <p style={{ color: "var(--text-secondary)", marginBottom: "20px", fontSize: "14px" }}>
                Are you sure you want to remove this budget target?
              </p>
              <div className="modal-buttons">
                <button onClick={() => setIsDeleteModalOpen(false)} className="btn-secondary">
                  Cancel
                </button>
                <button onClick={handleDeleteSubmit} className="btn-danger">
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Budgets;

import { useEffect, useState, useMemo } from "react";
import { useOutletContext } from "react-router-dom";
import { Plus, Edit2, Trash2, Calendar, CreditCard, RefreshCw, AlertCircle, CheckCircle } from "lucide-react";
import API from "../../api";
import { DATA_CHANGED_EVENT, emitDataChanged, parseLocalDate } from "../../utils/finance";
import "./Transactions.css";

const FREQUENCIES = [
  { value: "MONTHLY", label: "Monthly" },
  { value: "YEARLY", label: "Yearly" },
  { value: "WEEKLY", label: "Weekly" },
];

const PAYMENT_METHODS = [
  "UPI", "CREDIT_CARD", "DEBIT_CARD", "BANK_TRANSFER", "WALLET", "CASH"
];

function Subscriptions() {
  const { user } = useOutletContext();
  const [recurringList, setRecurringList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [formData, setFormData] = useState({
    title: "",
    amount: "",
    categoryName: "Subscriptions",
    frequency: "MONTHLY",
    nextDueDate: new Date().toISOString().split("T")[0],
    paymentMethod: "CREDIT_CARD",
    status: "ACTIVE",
  });

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteItem, setDeleteItem] = useState(null);

  const sym = user?.currency === "USD" ? "$" : user?.currency === "EUR" ? "€" : user?.currency === "GBP" ? "£" : user?.currency === "JPY" ? "¥" : "₹";
  const fmt = (n) => `${sym}${Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;

  const fetchRecurring = async () => {
    try {
      setLoading(true);
      const res = await API.get("/recurring-expenses");
      setRecurringList(res.data || []);
    } catch {
      setError("Failed to load recurring expenses.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecurring();
    const onData = () => fetchRecurring();
    window.addEventListener(DATA_CHANGED_EVENT, onData);
    return () => window.removeEventListener(DATA_CHANGED_EVENT, onData);
  }, []);

  // Summary calculations
  const monthlyTotal = useMemo(() => {
    return recurringList
      .filter(r => r.status === "ACTIVE")
      .reduce((sum, r) => {
        const amt = Number(r.amount || 0);
        if (r.frequency === "YEARLY") return sum + (amt / 12);
        if (r.frequency === "WEEKLY") return sum + (amt * 4.33);
        return sum + amt;
      }, 0);
  }, [recurringList]);

  const yearlyTotal = monthlyTotal * 12;

  const handleOpenAdd = () => {
    setEditId(null);
    setFormData({
      title: "",
      amount: "",
      categoryName: "Subscriptions",
      frequency: "MONTHLY",
      nextDueDate: new Date().toISOString().split("T")[0],
      paymentMethod: "CREDIT_CARD",
      status: "ACTIVE",
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item) => {
    setEditId(item.recurringId);
    setFormData({
      title: item.title,
      amount: item.amount,
      categoryName: item.categoryName || "Subscriptions",
      frequency: item.frequency || "MONTHLY",
      nextDueDate: item.nextDueDate || new Date().toISOString().split("T")[0],
      paymentMethod: item.paymentMethod || "CREDIT_CARD",
      status: item.status || "ACTIVE",
    });
    setIsModalOpen(true);
  };

  const handleModalSubmit = async (e) => {
    e.preventDefault();
    setError(""); setSuccess("");

    if (!formData.title || !formData.amount || !formData.nextDueDate) {
      setError("Please fill in all required fields.");
      return;
    }
    if (Number(formData.amount) <= 0) {
      setError("Amount must be positive.");
      return;
    }

    try {
      const payload = { ...formData, amount: Number(formData.amount) };
      if (editId) {
        await API.put(`/recurring-expenses/${editId}`, payload);
        setSuccess("Recurring expense updated.");
      } else {
        await API.post("/recurring-expenses", payload);
        setSuccess("Recurring expense created.");
      }
      setIsModalOpen(false);
      emitDataChanged();
      fetchRecurring();
    } catch (err) {
      setError(err.response?.data?.error || "Operation failed.");
    }
  };

  const handleToggleStatus = async (item) => {
    try {
      const nextStatus = item.status === "ACTIVE" ? "PAUSED" : "ACTIVE";
      await API.put(`/recurring-expenses/${item.recurringId}`, { ...item, status: nextStatus });
      setSuccess(`Subscription marked as ${nextStatus.toLowerCase()}.`);
      emitDataChanged();
      fetchRecurring();
    } catch {
      setError("Failed to update status.");
    }
  };

  const handleDeleteSubmit = async () => {
    if (!deleteItem) return;
    try {
      await API.delete(`/recurring-expenses/${deleteItem.recurringId}`);
      setSuccess("Recurring expense deleted.");
      setIsDeleteModalOpen(false);
      setDeleteItem(null);
      emitDataChanged();
      fetchRecurring();
    } catch {
      setError("Failed to delete recurring expense.");
    }
  };

  return (
    <div>
      {/* ── Metric Cards ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "16px", marginBottom: "20px" }}>
        <div className="stat-card">
          <div className="stat-card-label">Monthly Recurring Commitment</div>
          <div className="stat-card-value" style={{ fontSize: "24px", color: "var(--brand-gold)" }}>{fmt(monthlyTotal)}</div>
          <span className="stat-card-badge neutral"><RefreshCw size={10} />Normalized per month</span>
        </div>

        <div className="stat-card">
          <div className="stat-card-label">Annual Subscription Cost</div>
          <div className="stat-card-value" style={{ fontSize: "24px" }}>{fmt(yearlyTotal)}</div>
          <span className="stat-card-badge neutral"><Calendar size={10} />Total 12-month projection</span>
        </div>

        <div className="stat-card">
          <div className="stat-card-label">Active Subscriptions</div>
          <div className="stat-card-value" style={{ fontSize: "24px" }}>{recurringList.filter(r => r.status === "ACTIVE").length}</div>
          <span className="stat-card-badge up"><CheckCircle size={10} />Active recurring bills</span>
        </div>
      </div>

      {/* ── Table Card ── */}
      <div className="table-card">
        <div className="actions-header">
          <div>
            <span style={{ fontSize: "14px", color: "var(--text-secondary)" }}>
              Manage your fixed monthly bills, subscriptions, rent, insurance, and recurring payments.
            </span>
          </div>
          <button onClick={handleOpenAdd} className="action-btn">
            <Plus size={16} /> <span>Add Recurring Bill</span>
          </button>
        </div>

        {error && <div className="alert-banner error">{error}</div>}
        {success && <div className="alert-banner success">{success}</div>}

        <div className="table-responsive">
          <table className="finance-table">
            <thead>
              <tr>
                <th>Subscription / Bill</th>
                <th>Category</th>
                <th>Frequency</th>
                <th>Payment Method</th>
                <th>Next Due Date</th>
                <th>Status</th>
                <th>Amount</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {recurringList.length > 0 ? (
                recurringList.map((item) => (
                  <tr key={item.recurringId}>
                    <td style={{ fontWeight: "600" }}>{item.title}</td>
                    <td>{item.categoryName || "General"}</td>
                    <td><span className="pm-chip">{item.frequency}</span></td>
                    <td><span className="pm-chip">{item.paymentMethod || "CREDIT_CARD"}</span></td>
                    <td>{parseLocalDate(item.nextDueDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</td>
                    <td>
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(item)}
                        className={`tag ${item.status === "ACTIVE" ? "income" : "expense"}`}
                        style={{ cursor: "pointer", fontFamily: "inherit" }}
                        title="Click to toggle status"
                      >
                        {item.status}
                      </button>
                    </td>
                    <td style={{ fontWeight: "700" }}>{fmt(item.amount)}</td>
                    <td style={{ textAlign: "right" }}>
                      <div className="table-actions" style={{ justifyContent: "flex-end" }}>
                        <button onClick={() => handleOpenEdit(item)} className="icon-action-btn edit" title="Edit"><Edit2 size={15} /></button>
                        <button onClick={() => { setDeleteItem(item); setIsDeleteModalOpen(true); }} className="icon-action-btn delete" title="Delete"><Trash2 size={15} /></button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8" className="no-data">
                    {loading ? "Loading subscriptions..." : "No recurring expenses or subscriptions tracked yet."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Modal */}
        {isModalOpen && (
          <div className="modal-overlay">
            <div className="modal-content">
              <div className="modal-header">
                <h3>{editId ? "Edit Recurring Expense" : "New Recurring Expense"}</h3>
              </div>
              <form onSubmit={handleModalSubmit}>
                <div className="input-group">
                  <label>Title / Subscription Name</label>
                  <input type="text" placeholder="e.g. Netflix, Apartment Rent" value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} required />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                  <div className="input-group">
                    <label>Amount</label>
                    <input type="number" step="0.01" min="0.01" placeholder="0.00" value={formData.amount} onChange={e => setFormData({ ...formData, amount: e.target.value })} required />
                  </div>
                  <div className="input-group">
                    <label>Frequency</label>
                    <select value={formData.frequency} onChange={e => setFormData({ ...formData, frequency: e.target.value })}>
                      {FREQUENCIES.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
                    </select>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                  <div className="input-group">
                    <label>Category</label>
                    <input type="text" placeholder="e.g. Utilities, Housing" value={formData.categoryName} onChange={e => setFormData({ ...formData, categoryName: e.target.value })} />
                  </div>
                  <div className="input-group">
                    <label>Payment Method</label>
                    <select value={formData.paymentMethod} onChange={e => setFormData({ ...formData, paymentMethod: e.target.value })}>
                      {PAYMENT_METHODS.map(pm => <option key={pm} value={pm}>{pm.replace("_", " ")}</option>)}
                    </select>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                  <div className="input-group">
                    <label>Next Due Date</label>
                    <input type="date" value={formData.nextDueDate} onChange={e => setFormData({ ...formData, nextDueDate: e.target.value })} required />
                  </div>
                  <div className="input-group">
                    <label>Status</label>
                    <select value={formData.status} onChange={e => setFormData({ ...formData, status: e.target.value })}>
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="PAUSED">PAUSED</option>
                    </select>
                  </div>
                </div>

                <div className="modal-buttons">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary">Cancel</button>
                  <button type="submit" className="btn-primary">Save Recurring Expense</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Delete Confirmation */}
        {isDeleteModalOpen && (
          <div className="modal-overlay">
            <div className="modal-content" style={{ maxWidth: "420px" }}>
              <div className="modal-header"><h3>Delete Recurring Expense</h3></div>
              <p style={{ color: "var(--text-secondary)", marginBottom: "20px", fontSize: "14px" }}>
                Are you sure you want to delete <strong>"{deleteItem?.title}"</strong>?
              </p>
              <div className="modal-buttons">
                <button onClick={() => setIsDeleteModalOpen(false)} className="btn-secondary">Cancel</button>
                <button onClick={handleDeleteSubmit} className="btn-danger">Delete</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Subscriptions;

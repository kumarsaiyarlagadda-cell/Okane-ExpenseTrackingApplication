import { useEffect, useState, useMemo } from "react";
import { useOutletContext } from "react-router-dom";
import { Plus, Edit2, Trash2, Search, Filter, ArrowUpDown, ChevronLeft, ChevronRight } from "lucide-react";
import API from "../../api";
import AddTransactionModal from "../../components/AddTransactionModal";
import { DATA_CHANGED_EVENT, emitDataChanged, parseLocalDate } from "../../utils/finance";
import "./Transactions.css";

const PAYMENT_METHODS = [
  { value: "", label: "All Payment Methods" },
  { value: "UPI", label: "UPI / QR" },
  { value: "CREDIT_CARD", label: "Credit Card" },
  { value: "DEBIT_CARD", label: "Debit Card" },
  { value: "BANK_TRANSFER", label: "Bank Transfer" },
  { value: "CASH", label: "Cash" },
  { value: "WALLET", label: "Digital Wallet" },
];

function Transactions() {
  const { user } = useOutletContext();
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Filters
  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [filterPaymentMethod, setFilterPaymentMethod] = useState("");
  const [sortBy, setSortBy] = useState("date-desc");

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Modals
  const [addOpen, setAddOpen] = useState(false);

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [formData, setFormData] = useState({
    title: "",
    amount: "",
    type: "EXPENSE",
    categoryId: "",
    paymentMethod: "UPI",
    description: "",
    transactionDate: new Date().toISOString().split("T")[0],
  });

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deleteItem, setDeleteItem] = useState(null);

  const sym = user?.currency === "USD" ? "$" : user?.currency === "EUR" ? "€" : user?.currency === "GBP" ? "£" : user?.currency === "JPY" ? "¥" : "₹";
  const fmtCur = (n) =>
    `${sym}${Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const loadData = async () => {
    try {
      setLoading(true);
      const [txRes, catRes] = await Promise.all([
        API.get("/transactions"),
        API.get("/categories"),
      ]);
      setTransactions(txRes.data || []);
      setCategories(catRes.data || []);
    } catch {
      setError("Failed to fetch transaction data.");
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

  const openEdit = (tx) => {
    setError("");
    setSuccess("");
    setEditId(tx.transactionId);
    setFormData({
      title: tx.title,
      amount: tx.amount,
      type: tx.type,
      categoryId: tx.categoryId || "",
      paymentMethod: tx.paymentMethod || "UPI",
      description: tx.description || "",
      transactionDate: tx.transactionDate,
    });
    setIsEditOpen(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setError(""); setSuccess("");
    if (!formData.title || !formData.amount || !formData.categoryId || !formData.transactionDate) {
      setError("Please fill in all required fields.");
      return;
    }
    if (Number(formData.amount) <= 0) {
      setError("Amount must be greater than zero.");
      return;
    }
    try {
      await API.put(`/transactions/${editId}`, {
        ...formData,
        amount: Number(formData.amount),
        categoryId: Number(formData.categoryId),
      });
      setSuccess("Transaction updated successfully.");
      setIsEditOpen(false);
      emitDataChanged();
      loadData();
    } catch (err) {
      setError(err.response?.data?.error || "Update failed.");
    }
  };

  const handleDelete = async () => {
    if (!deleteItem) return;
    try {
      await API.delete(`/transactions/${deleteItem.transactionId}`);
      setSuccess("Transaction deleted successfully.");
      setIsDeleteOpen(false);
      setDeleteItem(null);
      emitDataChanged();
      loadData();
    } catch {
      setError("Failed to delete transaction.");
    }
  };

  // Filtered and Sorted list
  const filtered = useMemo(() => {
    return transactions.filter((t) => {
      const q = search.toLowerCase();
      const matchesSearch =
        t.title.toLowerCase().includes(q) ||
        (t.description || "").toLowerCase().includes(q) ||
        (t.categoryName || "").toLowerCase().includes(q);
      const matchesType = filterType === "" || t.type === filterType;
      const matchesCategory = filterCategory === "" || t.categoryId === Number(filterCategory);
      const matchesPayment = filterPaymentMethod === "" || t.paymentMethod === filterPaymentMethod;

      return matchesSearch && matchesType && matchesCategory && matchesPayment;
    }).sort((a, b) => {
      if (sortBy === "date-desc") return parseLocalDate(b.transactionDate) - parseLocalDate(a.transactionDate);
      if (sortBy === "date-asc") return parseLocalDate(a.transactionDate) - parseLocalDate(b.transactionDate);
      if (sortBy === "amount-desc") return Number(b.amount) - Number(a.amount);
      if (sortBy === "amount-asc") return Number(a.amount) - Number(b.amount);
      return 0;
    });
  }, [transactions, search, filterType, filterCategory, filterPaymentMethod, sortBy]);

  // Paginated slice
  const totalPages = Math.ceil(filtered.length / pageSize) || 1;
  const paginated = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  return (
    <div className="table-card">
      {/* ── Action & Filter Header ── */}
      <div className="actions-header">
        <div className="filters-bar">
          <div className="search-input-wrap">
            <Search size={16} className="search-icon" />
            <input
              className="filter-input search-field"
              placeholder="Search by title, description or category..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }}
            />
          </div>

          <select className="filter-input" value={filterType} onChange={(e) => { setFilterType(e.target.value); setCurrentPage(1); }}>
            <option value="">All Types</option>
            <option value="INCOME">Income</option>
            <option value="EXPENSE">Expense</option>
          </select>

          <select className="filter-input" value={filterCategory} onChange={(e) => { setFilterCategory(e.target.value); setCurrentPage(1); }}>
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.categoryId} value={c.categoryId}>{c.categoryName} ({c.type})</option>
            ))}
          </select>

          <select className="filter-input" value={filterPaymentMethod} onChange={(e) => { setFilterPaymentMethod(e.target.value); setCurrentPage(1); }}>
            {PAYMENT_METHODS.map((pm) => (
              <option key={pm.value} value={pm.value}>{pm.label}</option>
            ))}
          </select>

          <select className="filter-input" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            <option value="date-desc">Newest Date</option>
            <option value="date-asc">Oldest Date</option>
            <option value="amount-desc">Highest Amount</option>
            <option value="amount-asc">Lowest Amount</option>
          </select>
        </div>

        <button onClick={() => setAddOpen(true)} className="action-btn">
          <Plus size={16} /> <span>Add Transaction</span>
        </button>
      </div>

      {error && <div className="alert-banner error">{error}</div>}
      {success && <div className="alert-banner success">{success}</div>}

      {/* ── Transactions Table ── */}
      <div className="table-responsive">
        <table className="finance-table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Category</th>
              <th>Type</th>
              <th>Payment Method</th>
              <th>Date</th>
              <th>Description</th>
              <th>Amount</th>
              <th style={{ textAlign: "right" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {paginated.length > 0 ? paginated.map((t) => (
              <tr key={t.transactionId}>
                <td style={{ fontWeight: "600" }}>{t.title}</td>
                <td>{t.categoryName || "Uncategorized"}</td>
                <td><span className={`tag ${t.type.toLowerCase()}`}>{t.type}</span></td>
                <td><span className="pm-chip">{t.paymentMethod || "UPI"}</span></td>
                <td>{parseLocalDate(t.transactionDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</td>
                <td style={{ color: "var(--text-muted)", fontSize: "13px" }}>{t.description || "—"}</td>
                <td>
                  <span className={`amount-text ${t.type.toLowerCase()}`}>
                    {t.type === "INCOME" ? "+" : "−"}{fmtCur(t.amount)}
                  </span>
                </td>
                <td style={{ textAlign: "right" }}>
                  <div className="table-actions" style={{ justifyContent: "flex-end" }}>
                    <button onClick={() => openEdit(t)} className="icon-action-btn edit" title="Edit"><Edit2 size={15} /></button>
                    <button onClick={() => { setDeleteItem(t); setIsDeleteOpen(true); }} className="icon-action-btn delete" title="Delete"><Trash2 size={15} /></button>
                  </div>
                </td>
              </tr>
            )) : (
              <tr>
                <td colSpan="8" className="no-data">
                  {loading ? "Loading transactions…" : "No transactions match your search criteria."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* ── Pagination controls ── */}
      {filtered.length > 0 && (
        <div className="pagination-bar">
          <div className="pagination-info">
            Showing {((currentPage - 1) * pageSize) + 1} to {Math.min(currentPage * pageSize, filtered.length)} of {filtered.length} entries
          </div>
          <div className="pagination-controls">
            <select
              className="filter-input"
              style={{ minWidth: "90px", padding: "5px 8px" }}
              value={pageSize}
              onChange={(e) => { setPageSize(Number(e.target.value)); setCurrentPage(1); }}
              aria-label="Rows per page"
            >
              <option value={10}>10 / page</option>
              <option value={25}>25 / page</option>
              <option value={50}>50 / page</option>
            </select>
            <button
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
              className="page-btn"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="page-indicator">Page {currentPage} of {totalPages}</span>
            <button
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
              className="page-btn"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* ── Add modal ── */}
      <AddTransactionModal
        isOpen={addOpen}
        onClose={() => setAddOpen(false)}
        onSuccess={() => { setAddOpen(false); loadData(); }}
      />

      {/* ── Edit Modal ── */}
      {isEditOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header"><h3>Edit Transaction</h3></div>
            <form onSubmit={handleEditSubmit}>
              <div className="input-group">
                <label>Title</label>
                <input value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} required />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div className="input-group">
                  <label>Amount</label>
                  <input type="number" step="0.01" min="0.01" value={formData.amount} onChange={(e) => setFormData({ ...formData, amount: e.target.value })} required />
                </div>
                <div className="input-group">
                  <label>Type</label>
                  <select value={formData.type} onChange={(e) => setFormData({ ...formData, type: e.target.value, categoryId: categories.find(c => c.type === e.target.value)?.categoryId || "" })}>
                    <option value="EXPENSE">Expense</option>
                    <option value="INCOME">Income</option>
                  </select>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div className="input-group">
                  <label>Category</label>
                  <select value={formData.categoryId} onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })} required>
                    <option value="">Select Category</option>
                    {categories.filter(c => c.type === formData.type).map(c => (
                      <option key={c.categoryId} value={c.categoryId}>{c.categoryName}</option>
                    ))}
                  </select>
                </div>
                <div className="input-group">
                  <label>Payment Method</label>
                  <select value={formData.paymentMethod} onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}>
                    {PAYMENT_METHODS.filter(p => p.value !== "").map(pm => (
                      <option key={pm.value} value={pm.value}>{pm.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="input-group">
                <label>Date</label>
                <input type="date" value={formData.transactionDate} onChange={(e) => setFormData({ ...formData, transactionDate: e.target.value })} required />
              </div>

              <div className="input-group">
                <label>Description / Notes</label>
                <textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} rows={3} />
              </div>

              {error && <div className="alert-banner error">{error}</div>}

              <div className="modal-buttons">
                <button type="button" onClick={() => setIsEditOpen(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Delete Confirmation Modal ── */}
      {isDeleteOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: "420px" }}>
            <div className="modal-header"><h3>Delete Transaction</h3></div>
            <p style={{ color: "var(--text-secondary)", marginBottom: "20px", fontSize: "14px" }}>
              Are you sure you want to delete <strong>"{deleteItem?.title}"</strong> ({fmtCur(deleteItem?.amount)})? This action cannot be undone.
            </p>
            <div className="modal-buttons">
              <button onClick={() => setIsDeleteOpen(false)} className="btn-secondary">Cancel</button>
              <button onClick={handleDelete} className="btn-danger">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Transactions;

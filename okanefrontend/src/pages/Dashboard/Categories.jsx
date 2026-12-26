import { useEffect, useState, useMemo } from "react";
import { useOutletContext } from "react-router-dom";
import { Plus, Edit2, Trash2, AlertTriangle } from "lucide-react";
import API from "../../api";
import { DATA_CHANGED_EVENT, emitDataChanged } from "../../utils/finance";
import "./Transactions.css";

function Categories() {
  const { user } = useOutletContext();
  const [categories, setCategories] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [formData, setFormData] = useState({
    categoryName: "",
    type: "EXPENSE",
  });

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteCategoryItem, setDeleteCategoryItem] = useState(null);

  const sym = user?.currency === "USD" ? "$" : user?.currency === "EUR" ? "€" : user?.currency === "GBP" ? "£" : user?.currency === "JPY" ? "¥" : "₹";
  const fmtCur = (n) =>
    `${sym}${Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;

  const fetchData = async () => {
    try {
      setLoading(true);
      const [catRes, txRes] = await Promise.all([
        API.get("/categories"),
        API.get("/transactions"),
      ]);
      setCategories(catRes.data || []);
      setTransactions(txRes.data || []);
    } catch {
      setError("Failed to load category information.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const onData = () => fetchData();
    window.addEventListener(DATA_CHANGED_EVENT, onData);
    return () => window.removeEventListener(DATA_CHANGED_EVENT, onData);
  }, []);

  // Compute spending & transaction count per category
  const categoryStats = useMemo(() => {
    const stats = {};
    categories.forEach((cat) => {
      const catTx = transactions.filter((t) => t.categoryId === cat.categoryId);
      const totalAmount = catTx.reduce((sum, t) => sum + Number(t.amount || 0), 0);
      stats[cat.categoryId] = {
        count: catTx.length,
        totalAmount,
      };
    });
    return stats;
  }, [categories, transactions]);

  const handleOpenAdd = () => {
    setEditId(null);
    setFormData({ categoryName: "", type: "EXPENSE" });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (cat) => {
    setEditId(cat.categoryId);
    setFormData({ categoryName: cat.categoryName, type: cat.type });
    setIsModalOpen(true);
  };

  const handleOpenDelete = (cat) => {
    setDeleteCategoryItem(cat);
    setIsDeleteModalOpen(true);
  };

  const handleModalSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!formData.categoryName.trim()) {
      setError("Category name is required.");
      return;
    }

    try {
      if (editId) {
        await API.put(`/categories/${editId}`, formData);
        setSuccess("Category updated successfully.");
      } else {
        await API.post("/categories", formData);
        setSuccess("Category created successfully.");
      }
      setIsModalOpen(false);
      emitDataChanged();
      fetchData();
    } catch (err) {
      setError(err.response?.data?.error || "Operation failed.");
    }
  };

  const handleDeleteSubmit = async () => {
    if (!deleteCategoryItem) return;
    setError(""); setSuccess("");
    const stats = categoryStats[deleteCategoryItem.categoryId];
    if (stats && stats.count > 0) {
      setError(`Cannot delete "${deleteCategoryItem.categoryName}" because it is currently linked to ${stats.count} active transaction(s). Please reassign or delete those transactions first.`);
      setIsDeleteModalOpen(false);
      return;
    }

    try {
      await API.delete(`/categories/${deleteCategoryItem.categoryId}`);
      setSuccess("Category deleted successfully.");
      setIsDeleteModalOpen(false);
      setDeleteCategoryItem(null);
      emitDataChanged();
      fetchData();
    } catch {
      setError("Failed to delete category.");
    }
  };

  return (
    <div className="table-card">
      <div className="actions-header">
        <div>
          <span style={{ fontSize: "14px", color: "var(--text-secondary)" }}>
            Classify and track your spending & income across custom categories.
          </span>
        </div>
        <button onClick={handleOpenAdd} className="action-btn">
          <Plus size={16} />
          <span>Add Category</span>
        </button>
      </div>

      {error && <div className="alert-banner error">{error}</div>}
      {success && <div className="alert-banner success">{success}</div>}

      <div className="table-responsive">
        <table className="finance-table">
          <thead>
            <tr>
              <th>Category Name</th>
              <th>Type</th>
              <th>Total Transactions</th>
              <th>Volume / Amount</th>
              <th style={{ textAlign: "right" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {categories.length > 0 ? (
              categories.map((c) => {
                const stats = categoryStats[c.categoryId] || { count: 0, totalAmount: 0 };
                return (
                  <tr key={c.categoryId}>
                    <td style={{ fontWeight: "600" }}>{c.categoryName}</td>
                    <td>
                      <span className={`tag ${c.type.toLowerCase()}`}>
                        {c.type}
                      </span>
                    </td>
                    <td>{stats.count} transaction{stats.count !== 1 ? "s" : ""}</td>
                    <td style={{ fontWeight: "700" }}>{fmtCur(stats.totalAmount)}</td>
                    <td style={{ textAlign: "right" }}>
                      <div className="table-actions" style={{ justifyContent: "flex-end" }}>
                        <button onClick={() => handleOpenEdit(c)} className="icon-action-btn edit" title="Edit">
                          <Edit2 size={15} />
                        </button>
                        <button onClick={() => handleOpenDelete(c)} className="icon-action-btn delete" title="Delete">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan="5" className="no-data">
                  {loading ? "Loading categories..." : "No categories configured yet"}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>{editId ? "Edit Category" : "New Category"}</h3>
            </div>
            <form onSubmit={handleModalSubmit}>
              <div className="input-group">
                <label>Category Name</label>
                <input
                  type="text"
                  placeholder="e.g. Groceries, Subscriptions"
                  value={formData.categoryName}
                  onChange={(e) => setFormData({ ...formData, categoryName: e.target.value })}
                  required
                />
              </div>

              <div className="input-group">
                <label>Category Type</label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                >
                  <option value="EXPENSE">Expense</option>
                  <option value="INCOME">Income</option>
                </select>
              </div>

              <div className="modal-buttons">
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary">
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Save Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: "420px" }}>
            <div className="modal-header">
              <h3>Delete Category</h3>
            </div>
            <p style={{ color: "var(--text-secondary)", marginBottom: "20px", fontSize: "14px" }}>
              Are you sure you want to delete <strong>"{deleteCategoryItem?.categoryName}"</strong>?
              {categoryStats[deleteCategoryItem?.categoryId]?.count > 0 && (
                <span style={{ color: "var(--color-expense)", display: "flex", alignItems: "center", gap: "6px", marginTop: "8px", fontWeight: "600" }}>
                  <AlertTriangle size={16} /> This category is used by {categoryStats[deleteCategoryItem?.categoryId]?.count} transaction(s). Deletion will be blocked.
                </span>
              )}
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
  );
}

export default Categories;

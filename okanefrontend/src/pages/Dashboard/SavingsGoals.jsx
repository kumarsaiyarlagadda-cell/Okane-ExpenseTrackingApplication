import { useEffect, useRef, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { ImagePlus, Edit2, Plus, Target, Trash2, TrendingUp, X } from "lucide-react";
import API from "../../api";
import { DATA_CHANGED_EVENT, emitDataChanged, parseLocalDate } from "../../utils/finance";
import "./Transactions.css";
import "./SavingsGoals.css";

const GOAL_COLORS = ["#2f5d4e", "#786a56", "#465b6b", "#52504a", "#3d544c", "#6c604f"];

/* ── localStorage helpers ── */
const LS_KEY = "okane_goal_images";

function loadGoalImages() {
  try { return JSON.parse(localStorage.getItem(LS_KEY) || "{}"); }
  catch { return {}; }
}

function saveGoalImage(goalId, dataUrl) {
  const map = loadGoalImages();
  if (dataUrl) map[goalId] = dataUrl;
  else delete map[goalId];
  localStorage.setItem(LS_KEY, JSON.stringify(map));
}

/* ── Image picker sub-component ── */
function ImagePicker({ preview, onChange, onClear }) {
  const inputRef = useRef(null);
  return (
    <div className="sg-img-picker">
      {preview ? (
        <div className="sg-img-preview-wrap">
          <img src={preview} alt="goal" className="sg-img-preview" />
          <button type="button" className="sg-img-clear" onClick={onClear} title="Remove image">
            <X size={13} />
          </button>
        </div>
      ) : (
        <button type="button" className="sg-img-drop" onClick={() => inputRef.current?.click()}>
          <ImagePlus size={22} className="sg-img-drop-icon" />
          <span className="sg-img-drop-label">Add Goal Image</span>
          <span className="sg-img-drop-sub">JPG, PNG or WebP · max 2 MB</span>
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        style={{ display: "none" }}
        onChange={onChange}
      />
      {preview && (
        <button type="button" className="sg-img-change" onClick={() => inputRef.current?.click()}>
          Change image
        </button>
      )}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════ */

function SavingsGoals() {
  const { user } = useOutletContext();
  const [goals,   setGoals]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState("");
  const [success, setSuccess] = useState("");

  const [isModalOpen,   setIsModalOpen]   = useState(false);
  const [editId,        setEditId]        = useState(null);
  const [formData,      setFormData]      = useState({ goalName: "", targetAmount: "", currentAmount: "0", deadline: "" });
  const [imagePreview,  setImagePreview]  = useState(null); // base64 in the modal

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteId,          setDeleteId]          = useState(null);

  // All goal images from localStorage
  const [goalImages, setGoalImages] = useState(loadGoalImages);

  const sym = { USD: "$", EUR: "€", GBP: "£", JPY: "¥" }[user?.currency] || "₹";
  const fmt = (n) => `${sym}${Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;

  const fetchGoals = async () => {
    try {
      setLoading(true);
      const res = await API.get("/goals");
      setGoals(res.data);
    } catch { setError("Failed to load savings goals."); }
    finally   { setLoading(false); }
  };

  useEffect(() => {
    fetchGoals();
    const onData = () => fetchGoals();
    window.addEventListener(DATA_CHANGED_EVENT, onData);
    return () => window.removeEventListener(DATA_CHANGED_EVENT, onData);
  }, []);

  /* ── Open add modal ── */
  const handleOpenAdd = () => {
    setEditId(null);
    setFormData({ goalName: "", targetAmount: "", currentAmount: "0", deadline: "" });
    setImagePreview(null);
    setError("");
    setIsModalOpen(true);
  };

  /* ── Open edit modal ── */
  const handleOpenEdit = (g) => {
    setEditId(g.goalId);
    setFormData({ goalName: g.goalName, targetAmount: g.targetAmount, currentAmount: g.currentAmount, deadline: g.deadline });
    setImagePreview(goalImages[g.goalId] || null);
    setError("");
    setIsModalOpen(true);
  };

  /* ── Image file picked ── */
  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { setError("Image must be under 2 MB."); return; }
    const reader = new FileReader();
    reader.onload = (ev) => setImagePreview(ev.target.result);
    reader.readAsDataURL(file);
  };

  /* ── Submit add / edit ── */
  const handleModalSubmit = async (e) => {
    e.preventDefault();
    setError(""); setSuccess("");
    if (!formData.goalName || !formData.targetAmount || !formData.deadline) {
      setError("Please fill in all required fields."); return;
    }
    try {
      const payload = {
        ...formData,
        targetAmount: Number(formData.targetAmount),
        currentAmount: Number(formData.currentAmount || 0),
      };
      let savedId = editId;
      if (editId) {
        await API.put(`/goals/${editId}`, payload);
        setSuccess("Goal updated.");
      } else {
        const res = await API.post("/goals", payload);
        savedId = res.data?.goalId || res.data?.id;
        setSuccess("Goal created.");
      }

      // Persist image to localStorage
      if (savedId) {
        saveGoalImage(savedId, imagePreview);
        setGoalImages(loadGoalImages());
      }

      setIsModalOpen(false);
      emitDataChanged();
      fetchGoals();
    } catch (err) { setError(err.response?.data?.error || "Operation failed."); }
  };

  /* ── Delete ── */
  const handleDeleteSubmit = async () => {
    try {
      await API.delete(`/goals/${deleteId}`);
      saveGoalImage(deleteId, null);   // remove image too
      setGoalImages(loadGoalImages());
      setSuccess("Goal deleted.");
      setIsDeleteModalOpen(false);
      emitDataChanged();
      fetchGoals();
    } catch { setError("Failed to delete goal."); }
  };

  const daysLeft = (deadline) => {
    const diff = Math.ceil((parseLocalDate(deadline) - new Date()) / 86400000);
    if (diff < 0)  return { label: "Overdue",   color: "#8e4a42" };
    if (diff === 0) return { label: "Due today", color: "#786a56" };
    return { label: `${diff}d left`, color: "#7c7a72" };
  };

  /* Summary totals */
  const totalSaved  = goals.reduce((s, g) => s + (Number(g.currentAmount) || 0), 0);
  const totalTarget = goals.reduce((s, g) => s + (Number(g.targetAmount)  || 0), 0);
  const overallPct  = totalTarget > 0 ? Math.min((totalSaved / totalTarget) * 100, 100) : 0;

  return (
    <div>
      {/* Summary strip */}
      {goals.length > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "16px", marginBottom: "20px" }}>
          {[
            { label: "Total Saved",   value: fmt(totalSaved),              badge: `${overallPct.toFixed(0)}% of target`                           },
            { label: "Total Target",  value: fmt(totalTarget),             badge: `${goals.length} active goal${goals.length !== 1 ? "s" : ""}` },
            { label: "Remaining",     value: fmt(totalTarget - totalSaved), badge: "To reach all goals"                                           },
          ].map(card => (
            <div key={card.label} className="stat-card">
              <div className="stat-card-label">{card.label}</div>
              <div className="stat-card-value" style={{ fontSize: "24px" }}>{card.value}</div>
              <span className="stat-card-badge neutral"><TrendingUp size={10} />{card.badge}</span>
            </div>
          ))}
        </div>
      )}

      {/* Main card */}
      <div className="table-card">
        <div className="actions-header">
          <span style={{ fontSize: "13px", color: "#bbb" }}>Track your financial goals and measure progress.</span>
          <button onClick={handleOpenAdd} className="action-btn">
            <Plus size={15} /> Add Goal
          </button>
        </div>

        {error   && <div className="alert-banner error">{error}</div>}
        {success && <div className="alert-banner success">{success}</div>}

        {loading ? (
          <div className="no-data">Loading goals...</div>
        ) : goals.length === 0 ? (
          <div style={{ textAlign: "center", padding: "60px 0" }}>
            <Target size={40} style={{ color: "#e0dbd3", marginBottom: "14px" }} />
            <p style={{ fontSize: "15px", fontWeight: "600", color: "#555" }}>No goals yet</p>
            <p style={{ fontSize: "13px", color: "#bbb", marginTop: "6px" }}>Add your first savings goal to get started</p>
          </div>
        ) : (
          <div className="sg-grid">
            {goals.map((g, i) => {
              const pct        = g.targetAmount > 0 ? Math.min((g.currentAmount / g.targetAmount) * 100, 100) : 0;
              const isComplete = Number(g.currentAmount) >= Number(g.targetAmount);
              const dl         = daysLeft(g.deadline);
              const color      = GOAL_COLORS[i % GOAL_COLORS.length];
              const img        = goalImages[g.goalId];

              return (
                <div key={g.goalId} className="sg-card">
                  {/* Goal image banner */}
                  {img ? (
                    <div className="sg-card-img-wrap">
                      <img src={img} alt={g.goalName} className="sg-card-img" />
                      {isComplete && <span className="sg-card-complete-ribbon">✓ Goal Reached!</span>}
                    </div>
                  ) : (
                    <div className="sg-card-img-placeholder" style={{ background: `${color}12` }}>
                      <Target size={28} style={{ color: `${color}70` }} />
                      {isComplete && <span className="sg-card-complete-ribbon">✓ Goal Reached!</span>}
                    </div>
                  )}

                  {/* Card body */}
                  <div className="sg-card-body">
                    {/* Name + actions */}
                    <div className="sg-card-header">
                      <div className="sg-card-title-wrap">
                        <div className="sg-card-name">{g.goalName}</div>
                        <div className="sg-card-deadline" style={{ color: isComplete ? "var(--color-income)" : dl.color }}>
                          {isComplete ? "Reached" : dl.label}
                        </div>
                      </div>
                      <div className="sg-card-actions">
                        <button onClick={() => handleOpenEdit(g)} className="icon-action-btn edit" title="Edit"><Edit2 size={14} /></button>
                        <button onClick={() => { setDeleteId(g.goalId); setIsDeleteModalOpen(true); }} className="icon-action-btn delete" title="Delete"><Trash2 size={14} /></button>
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="sg-progress-track">
                      <div
                        className="sg-progress-fill"
                        style={{ width: `${pct}%`, background: isComplete ? "var(--color-income)" : color }}
                      />
                    </div>

                    {/* Amounts row */}
                    <div className="sg-amounts">
                      <div>
                        <div className="sg-amount-label">Saved</div>
                        <div className="sg-amount-value" style={{ color }}>{fmt(g.currentAmount)}</div>
                      </div>
                      <div className="sg-pct-badge">{pct.toFixed(0)}%</div>
                      <div style={{ textAlign: "right" }}>
                        <div className="sg-amount-label">Target</div>
                        <div className="sg-amount-value" style={{ color: "var(--text-primary)" }}>{fmt(g.targetAmount)}</div>
                      </div>
                    </div>

                    <div className="sg-card-footer">
                      Deadline: {new Date(g.deadline).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Add / Edit Modal ── */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content sg-modal">
            <div className="modal-header">
              <h3>{editId ? "Update Goal" : "New Savings Goal"}</h3>
            </div>

            <form onSubmit={handleModalSubmit}>
              {/* Image picker */}
              <div className="input-group">
                <label>Goal Image <span style={{ color: "#bbb", fontWeight: 400 }}>(optional)</span></label>
                <ImagePicker
                  preview={imagePreview}
                  onChange={handleImageChange}
                  onClear={() => setImagePreview(null)}
                />
              </div>

              <div className="input-group">
                <label>Goal Name</label>
                <input type="text" placeholder="e.g. Buy a PS5" value={formData.goalName} onChange={e => setFormData({ ...formData, goalName: e.target.value })} required />
              </div>
              <div className="input-group">
                <label>Target Amount</label>
                <input type="number" step="0.01" min="0" placeholder="0.00" value={formData.targetAmount} onChange={e => setFormData({ ...formData, targetAmount: e.target.value })} required />
              </div>
              <div className="input-group">
                <label>Amount Already Saved</label>
                <input type="number" step="0.01" min="0" placeholder="0.00" value={formData.currentAmount} onChange={e => setFormData({ ...formData, currentAmount: e.target.value })} required />
              </div>
              <div className="input-group">
                <label>Deadline</label>
                <input type="date" value={formData.deadline} onChange={e => setFormData({ ...formData, deadline: e.target.value })} required />
              </div>

              {error && <div className="alert-banner error" style={{ marginBottom: "12px" }}>{error}</div>}

              <div className="modal-buttons">
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Save Goal</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Delete Modal ── */}
      {isDeleteModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: "400px" }}>
            <div className="modal-header"><h3>Delete Goal</h3></div>
            <p style={{ color: "#888", fontSize: "14px", marginBottom: "20px" }}>Are you sure you want to delete this savings goal? This cannot be undone.</p>
            <div className="modal-buttons">
              <button onClick={() => setIsDeleteModalOpen(false)} className="btn-secondary">Cancel</button>
              <button onClick={handleDeleteSubmit} className="btn-danger">Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SavingsGoals;

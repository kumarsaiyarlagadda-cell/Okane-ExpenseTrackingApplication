import { useEffect, useRef, useState } from "react";
import { useNavigate, useOutletContext } from "react-router-dom";
import {
  User, Lock, Save, CheckCircle, XCircle, Bell, Palette, Download,
  Grid, LogOut, Smartphone, Calendar, Award, Clock,
  DollarSign, Shield, HelpCircle, FileText, Trash2, Edit2, X,
  Moon, Sun, Monitor, AlertCircle, Upload,
} from "lucide-react";
import API from "../../api";
import {
  applyTheme,
  emitDataChanged,
  emitPrefsChanged,
  getDefaultDashboardPrefs,
  getDefaultExpensePrefs,
  getStoredPrefs,
  setStoredPrefs,
} from "../../utils/finance";
import {
  exportCsvReport,
  exportExcelReport,
  exportPdfReport,
} from "../../utils/exportReport";
import "./Transactions.css";

function AlertBox({ msg, type }) {
  if (!msg) return null;
  return (
    <div
      className={`alert-banner ${type}`}
      style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "14px", marginBottom: "0" }}
    >
      {type === "error" ? <XCircle size={15} /> : <CheckCircle size={15} />}
      <span>{msg}</span>
    </div>
  );
}

const SECTIONS = [
  { id: "profile", label: "Profile", icon: User },
  { id: "security", label: "Account & Security", icon: Shield },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "expensePrefs", label: "Expense Preferences", icon: DollarSign },
  { id: "dashboardPrefs", label: "Dashboard Preferences", icon: Grid },
  { id: "privacy", label: "Data & Privacy", icon: FileText },
  { id: "support", label: "Support", icon: HelpCircle },
];

function Profile() {
  const { user, fetchUser } = useOutletContext();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [activeSection, setActiveSection] = useState("profile");
  const [feedback, setFeedback] = useState({ section: "", type: "", msg: "" });

  const showMsg = (section, type, msg) => setFeedback({ section, type, msg });
  const clearMsg = () => setFeedback({ section: "", type: "", msg: "" });

  // Profile
  const [profileData, setProfileData] = useState({
    fullName: user?.fullName || "",
    phone: user?.phone || "",
    email: user?.email || "",
    country: user?.country || "India",
    occupation: user?.occupation || "Salaried",
  });
  const [profileDraft, setProfileDraft] = useState({ ...profileData });
  const [editMode, setEditMode] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState(() => localStorage.getItem("okane_avatar") || null);

  useEffect(() => {
    if (!user) return;
    const synced = {
      fullName: user.fullName || "",
      phone: user.phone || "",
      email: user.email || "",
      country: user.country || "India",
      occupation: user.occupation || "Salaried",
    };
    setProfileData(synced);
    if (!editMode) setProfileDraft(synced);
  }, [user, editMode]);

  // Password
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [passwordLoading, setPasswordLoading] = useState(false);

  // Notifications
  const [notifications, setNotifications] = useState({
    budgetAlerts: true,
    expenseAlerts: true,
    incomeAlerts: true,
    goalReminders: true,
    recurringPaymentReminders: true,
    monthlyFinancialSummary: true,
    savingsMilestones: true,
    securityAlerts: true,
    syncNotifications: true,
  });
  const [notificationSaving, setNotificationSaving] = useState(false);

  useEffect(() => {
    API.get("/users/notification-preferences")
      .then(({ data }) => setNotifications((cur) => ({ ...cur, ...data, securityAlerts: true })))
      .catch(() => {});
  }, []);

  // Appearance
  const [appearance, setAppearance] = useState(() => ({
    theme: localStorage.getItem("theme") || user?.themePreference || "light",
    compactMode: getStoredPrefs("okane_appearance_prefs", { compactMode: false }).compactMode,
  }));

  // Expense Preferences
  const [categories, setCategories] = useState([]);
  const [expensePrefs, setExpensePrefs] = useState(getDefaultExpensePrefs);

  useEffect(() => {
    API.get("/categories")
      .then((res) => setCategories(res.data || []))
      .catch(() => {});
  }, []);

  // Dashboard Preferences
  const [dashboardPrefs, setDashboardPrefs] = useState(getDefaultDashboardPrefs);

  // Privacy Preferences
  const [dataSharingPrefs, setDataSharingPrefs] = useState(() =>
    getStoredPrefs("okane_privacy_prefs", { analyticsData: false, personalizationData: true })
  );
  const [busyAction, setBusyAction] = useState("");

  const getInitials = (name) => {
    if (!name) return "U";
    return name.split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase();
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showMsg("profile", "error", "Image must be under 2 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      setAvatarPreview(ev.target.result);
    };
    reader.readAsDataURL(file);
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    clearMsg();
    if (!profileDraft.fullName.trim()) {
      showMsg("profile", "error", "Full name is required.");
      return;
    }

    const payload = { fullName: profileDraft.fullName.trim() };
    if (profileDraft.phone !== profileData.phone) payload.phone = profileDraft.phone;
    if (profileDraft.country !== profileData.country) payload.country = profileDraft.country;
    if (profileDraft.occupation !== profileData.occupation) payload.occupation = profileDraft.occupation;

    try {
      setProfileLoading(true);
      await API.put("/users/profile", payload);
      setProfileData({ ...profileDraft });
      if (avatarPreview) localStorage.setItem("okane_avatar", avatarPreview);
      emitPrefsChanged();
      await fetchUser();
      setEditMode(false);
      showMsg("profile", "success", "Profile updated successfully.");
    } catch (err) {
      showMsg("profile", "error", err.response?.data?.error || "Update failed.");
    } finally {
      setProfileLoading(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    clearMsg();
    if (!passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword) {
      showMsg("security", "error", "All password fields are required.");
      return;
    }
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      showMsg("security", "error", "New passwords do not match.");
      return;
    }
    if (passwordData.newPassword.length < 8) {
      showMsg("security", "error", "New password must be at least 8 characters.");
      return;
    }
    try {
      setPasswordLoading(true);
      await API.put("/users/change-password", {
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword,
      });
      setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" });
      emitDataChanged();
      showMsg("security", "success", "Password updated successfully.");
    } catch (err) {
      showMsg("security", "error", err.response?.data?.error || "Password change failed.");
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleSignOutAll = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/signin");
  };

  const handleSaveNotifications = async () => {
    clearMsg();
    setNotificationSaving(true);
    try {
      await API.put("/users/notification-preferences", { ...notifications, securityAlerts: true });
      showMsg("notifications", "success", "Notification preferences saved.");
    } catch {
      showMsg("notifications", "error", "Failed to save notification preferences.");
    } finally {
      setNotificationSaving(false);
    }
  };

  const handleSaveAppearance = async () => {
    clearMsg();
    localStorage.setItem("theme", appearance.theme);
    setStoredPrefs("okane_appearance_prefs", { compactMode: appearance.compactMode });
    applyTheme(appearance.theme);
    document.documentElement.setAttribute("data-compact", appearance.compactMode ? "true" : "false");
    try {
      await API.put("/users/profile", { themePreference: appearance.theme });
      await fetchUser();
      showMsg("appearance", "success", "Appearance settings saved.");
    } catch {
      showMsg("appearance", "success", "Appearance applied locally.");
    }
  };

  const handleExport = async (format) => {
    clearMsg();
    setBusyAction(format);
    try {
      const cur = user?.currency || "INR";
      if (format === "CSV") await exportCsvReport(cur);
      if (format === "Excel") await exportExcelReport(cur);
      if (format === "PDF") await exportPdfReport(cur);
      showMsg("privacy", "success", `${format} report downloaded.`);
    } catch {
      showMsg("privacy", "error", `Failed to export ${format} report.`);
    } finally {
      setBusyAction("");
    }
  };

  const handleDownloadBackup = async () => {
    clearMsg();
    setBusyAction("backup");
    try {
      const [profileRes, txRes, catRes, budgetRes, goalRes, recRes] = await Promise.all([
        API.get("/users/profile"),
        API.get("/transactions"),
        API.get("/categories"),
        API.get("/budgets"),
        API.get("/goals"),
        API.get("/recurring-expenses"),
      ]);
      const backup = {
        exportedAt: new Date().toISOString(),
        profile: profileRes.data,
        categories: catRes.data,
        transactions: txRes.data,
        budgets: budgetRes.data,
        goals: goalRes.data,
        recurringExpenses: recRes.data,
      };
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `okane-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showMsg("privacy", "success", "Full account backup downloaded.");
    } catch {
      showMsg("privacy", "error", "Could not download account backup.");
    } finally {
      setBusyAction("");
    }
  };

  const handleClearCache = () => {
    const keepKeys = ["token", "user"];
    const keys = Object.keys(localStorage).filter((k) => !keepKeys.includes(k));
    keys.forEach((k) => localStorage.removeItem(k));
    applyTheme("light");
    document.documentElement.setAttribute("data-compact", "false");
    setAppearance({ theme: "light", compactMode: false });
    setAvatarPreview(null);
    emitPrefsChanged();
    showMsg("privacy", "success", "Local display cache cleared.");
  };

  const handleCsvImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    clearMsg();
    setBusyAction("import");
    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
      if (lines.length < 2) {
        showMsg("privacy", "error", "CSV file must include a header row and at least one transaction.");
        return;
      }
      const headers = lines[0].split(",").map((h) => h.replace(/"/g, "").trim().toLowerCase());
      const idx = (names) => headers.findIndex((h) => names.includes(h));
      const titleIdx = idx(["title", "name", "description"]);
      const amtIdx = idx(["amount", "value"]);
      const typeIdx = idx(["type", "transactiontype"]);
      const dateIdx = idx(["date", "transactiondate"]);
      const catIdx = idx(["category", "categoryname"]);
      const pmIdx = idx(["payment method", "paymentmethod", "payment"]);

      if (titleIdx === -1 || amtIdx === -1) {
        showMsg("privacy", "error", "CSV must contain at least Title and Amount columns.");
        return;
      }

      const catRes = await API.get("/categories");
      const allCats = catRes.data || [];
      let imported = 0;

      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i].match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || lines[i].split(",");
        const clean = (n) => (n >= 0 && cols[n] ? cols[n].replace(/^"|"$/g, "").trim() : "");
        const title = clean(titleIdx);
        const rawAmt = Number(clean(amtIdx).replace(/[^0-9.-]/g, ""));
        if (!title || !rawAmt || rawAmt <= 0) continue;

        const type = clean(typeIdx).toUpperCase() === "INCOME" ? "INCOME" : "EXPENSE";
        const catName = clean(catIdx).toLowerCase();
        const cat =
          allCats.find((c) => c.type === type && c.categoryName.toLowerCase() === catName) ||
          allCats.find((c) => c.type === type);
        if (!cat) continue;

        const dateVal = clean(dateIdx) || new Date().toISOString().slice(0, 10);
        await API.post("/transactions", {
          title,
          amount: rawAmt,
          type,
          categoryId: cat.categoryId,
          paymentMethod: clean(pmIdx).toUpperCase() || "UPI",
          transactionDate: dateVal.slice(0, 10),
          description: "Imported from CSV",
        });
        imported++;
      }

      emitDataChanged();
      showMsg("privacy", "success", `Imported ${imported} transaction${imported !== 1 ? "s" : ""}.`);
    } catch {
      showMsg("privacy", "error", "Could not parse or import CSV file.");
    } finally {
      setBusyAction("");
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-US", { month: "long", year: "numeric" })
    : "Active Member";

  const renderProfile = () => (
    <>
      <div className="settings-card">
        <div className="settings-card-head">
          <div className="settings-card-head-left">
            <div className="settings-card-icon"><User size={18} /></div>
            <div>
              <div className="settings-kicker">Personal</div>
              <div className="settings-title">Personal Information</div>
            </div>
          </div>
          {!editMode && (
            <button
              type="button"
              className="btn-secondary"
              style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
              onClick={() => {
                setProfileDraft({ ...profileData });
                setEditMode(true);
                clearMsg();
              }}
            >
              <Edit2 size={13} /> Edit Profile
            </button>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "18px", marginBottom: "24px", paddingBottom: "22px", borderBottom: "1px solid var(--border-color)" }}>
          <div style={{ position: "relative", flexShrink: 0 }}>
            <div style={{
              width: "74px", height: "74px", borderRadius: "50%",
              background: "var(--brand-accent)", color: "var(--text-inverse)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "24px", fontFamily: "var(--font-serif)",
              overflow: "hidden", border: "2px solid var(--border-color)",
            }}>
              {avatarPreview
                ? <img src={avatarPreview} alt="avatar" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                : getInitials(user?.fullName)}
            </div>
            {editMode && (
              <>
                <label
                  htmlFor="avatar-upload"
                  title="Upload photo"
                  style={{
                    position: "absolute", bottom: 0, right: 0, width: "24px", height: "24px",
                    borderRadius: "50%", background: "var(--text-primary)", color: "var(--text-inverse)",
                    display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer",
                    border: "2px solid var(--bg-surface)",
                  }}
                >
                  <Edit2 size={11} />
                </label>
                <input id="avatar-upload" type="file" accept="image/*" onChange={handleAvatarChange} style={{ display: "none" }} />
              </>
            )}
          </div>
          <div>
            <div style={{ fontFamily: "var(--font-serif)", fontSize: "21px", color: "var(--text-primary)" }}>
              {profileData.fullName || "Your Name"}
            </div>
            <div style={{ fontSize: "13px", color: "var(--text-muted)", marginBottom: "6px" }}>
              {profileData.email}
            </div>
            <span className="settings-status-pill">{user?.roleName === "ROLE_ADMIN" ? "Admin" : "Personal Plan"}</span>
          </div>
        </div>

        <form onSubmit={handleProfileSubmit}>
          <div className="settings-grid-2">
            <div className="input-group">
              <label>Full Name</label>
              <input
                type="text"
                value={editMode ? profileDraft.fullName : profileData.fullName}
                onChange={(e) => setProfileDraft({ ...profileDraft, fullName: e.target.value })}
                disabled={!editMode}
                required
              />
            </div>

            <div className="input-group">
              <label>Email Address</label>
              <input type="email" value={profileData.email} disabled style={{ opacity: 0.65, cursor: "not-allowed" }} />
            </div>

            <div className="input-group">
              <label>Phone Number</label>
              <input
                type="tel"
                value={editMode ? profileDraft.phone : profileData.phone}
                onChange={(e) => setProfileDraft({ ...profileDraft, phone: e.target.value })}
                placeholder="+91 XXXXXXXXXX"
                disabled={!editMode}
              />
            </div>

            <div className="input-group">
              <label>Country / Region</label>
              <input
                type="text"
                value={editMode ? profileDraft.country : profileData.country}
                onChange={(e) => setProfileDraft({ ...profileDraft, country: e.target.value })}
                placeholder="India"
                disabled={!editMode}
              />
            </div>

            <div className="input-group">
              <label>Occupation</label>
              <select
                value={editMode ? profileDraft.occupation : profileData.occupation}
                onChange={(e) => setProfileDraft({ ...profileDraft, occupation: e.target.value })}
                disabled={!editMode}
              >
                {["Salaried", "Self-employed", "Freelancer", "Student", "Business Owner", "Investor", "Homemaker", "Retired", "Other"].map((o) => (
                  <option key={o} value={o}>{o}</option>
                ))}
              </select>
            </div>
          </div>

          {feedback.section === "profile" && <AlertBox msg={feedback.msg} type={feedback.type} />}

          {editMode && (
            <div style={{ display: "flex", gap: "10px", marginTop: "18px" }}>
              <button type="submit" className="btn-primary" disabled={profileLoading} style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
                <Save size={14} /> {profileLoading ? "Saving…" : "Save Changes"}
              </button>
              <button
                type="button"
                className="btn-secondary"
                style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
                onClick={() => {
                  setProfileDraft({ ...profileData });
                  setAvatarPreview(localStorage.getItem("okane_avatar") || null);
                  setEditMode(false);
                  clearMsg();
                }}
              >
                <X size={14} /> Cancel
              </button>
            </div>
          )}
        </form>
      </div>

      <div className="settings-card">
        <div className="settings-card-head">
          <div className="settings-card-head-left">
            <div className="settings-card-icon"><Shield size={18} /></div>
            <div>
              <div className="settings-kicker">Overview</div>
              <div className="settings-title">Account Summary</div>
            </div>
          </div>
        </div>
        <div className="settings-grid-3">
          <div className="settings-tile">
            <Calendar size={16} style={{ color: "var(--text-muted)", marginBottom: "8px" }} />
            <div className="settings-kicker">Member Since</div>
            <div style={{ fontSize: "14px", fontWeight: 600, color: "var(--text-primary)" }}>{memberSince}</div>
          </div>
          <div className="settings-tile">
            <Award size={16} style={{ color: "var(--text-muted)", marginBottom: "8px" }} />
            <div className="settings-kicker">Auth Provider</div>
            <div style={{ fontSize: "14px", fontWeight: 600, color: "var(--text-primary)" }}>{user?.provider || "LOCAL"}</div>
          </div>
          <div className="settings-tile">
            <Clock size={16} style={{ color: "var(--text-muted)", marginBottom: "8px" }} />
            <div className="settings-kicker">Currency</div>
            <div style={{ fontSize: "14px", fontWeight: 600, color: "var(--text-primary)" }}>{user?.currency || "INR"}</div>
          </div>
        </div>
      </div>
    </>
  );

  const renderSecurity = () => (
    <>
      <div className="settings-card">
        <div className="settings-card-head">
          <div className="settings-card-head-left">
            <div className="settings-card-icon"><Lock size={18} /></div>
            <div>
              <div className="settings-kicker">Security</div>
              <div className="settings-title">Change Password</div>
            </div>
          </div>
        </div>
        <form onSubmit={handlePasswordSubmit}>
          <div className="input-group">
            <label>Current Password</label>
            <input type="password" value={passwordData.currentPassword} onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })} placeholder="Enter current password" required />
          </div>
          <div className="settings-grid-2">
            <div className="input-group">
              <label>New Password</label>
              <input type="password" value={passwordData.newPassword} onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })} placeholder="Minimum 8 characters" required />
            </div>
            <div className="input-group">
              <label>Confirm New Password</label>
              <input type="password" value={passwordData.confirmPassword} onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })} placeholder="Re-enter new password" required />
            </div>
          </div>
          {feedback.section === "security" && <AlertBox msg={feedback.msg} type={feedback.type} />}
          <button type="submit" className="btn-primary" disabled={passwordLoading} style={{ display: "inline-flex", alignItems: "center", gap: "8px", marginTop: "12px" }}>
            <Lock size={14} /> {passwordLoading ? "Updating…" : "Update Password"}
          </button>
        </form>
      </div>

      <div className="settings-card">
        <div className="settings-card-head">
          <div className="settings-card-head-left">
            <div className="settings-card-icon"><Smartphone size={18} /></div>
            <div>
              <div className="settings-kicker">Sessions</div>
              <div className="settings-title">Active Session</div>
            </div>
          </div>
          <span className="settings-status-pill ok">Active</span>
        </div>
        <div className="settings-tile" style={{ marginBottom: "14px" }}>
          <div style={{ fontSize: "13px", fontWeight: 600, color: "var(--text-primary)" }}>Current Browser Session</div>
          <div style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "2px" }}>Signed in as {user?.email}</div>
        </div>
        <button type="button" className="btn-secondary" onClick={handleSignOutAll} style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <LogOut size={14} /> Sign Out of This Session
        </button>
      </div>
    </>
  );

  const renderNotifications = () => (
    <div className="settings-card">
      <div className="settings-card-head">
        <div className="settings-card-head-left">
          <div className="settings-card-icon"><Bell size={18} /></div>
          <div>
            <div className="settings-kicker">Alerts</div>
            <div className="settings-title">Notification Preferences</div>
          </div>
        </div>
      </div>

      <div className="settings-grid-2">
        {[
          ["budgetAlerts", "Budget alerts"],
          ["expenseAlerts", "Expense alerts"],
          ["incomeAlerts", "Income alerts"],
          ["goalReminders", "Goal reminders"],
          ["recurringPaymentReminders", "Recurring payment reminders"],
          ["monthlyFinancialSummary", "Monthly financial summary"],
          ["savingsMilestones", "Savings milestones"],
          ["securityAlerts", "Security alerts (required)"],
          ["syncNotifications", "Sync notifications"],
        ].map(([key, label]) => (
          <label key={key} className="settings-check-row" style={{ opacity: key === "securityAlerts" ? 0.7 : 1 }}>
            <input
              type="checkbox"
              checked={Boolean(notifications[key])}
              disabled={key === "securityAlerts"}
              onChange={(e) => setNotifications({ ...notifications, [key]: e.target.checked })}
            />
            <span>{label}</span>
          </label>
        ))}
      </div>

      {feedback.section === "notifications" && <AlertBox msg={feedback.msg} type={feedback.type} />}

      <button type="button" className="btn-primary" disabled={notificationSaving} onClick={handleSaveNotifications} style={{ display: "inline-flex", alignItems: "center", gap: "8px", marginTop: "18px" }}>
        <Save size={14} /> {notificationSaving ? "Saving…" : "Save Preferences"}
      </button>
    </div>
  );

  const renderAppearance = () => (
    <div className="settings-card">
      <div className="settings-card-head">
        <div className="settings-card-head-left">
          <div className="settings-card-icon"><Palette size={18} /></div>
          <div>
            <div className="settings-kicker">Display</div>
            <div className="settings-title">Appearance Settings</div>
          </div>
        </div>
      </div>

      <div className="input-group">
        <label>Color Theme</label>
        <div className="settings-grid-3">
          {[
            { value: "light", label: "Light", icon: Sun },
            { value: "dark", label: "Dark", icon: Moon },
            { value: "system", label: "System", icon: Monitor },
          ].map(({ value, label, icon: Icon }) => {
            const active = appearance.theme === value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => {
                  setAppearance((cur) => ({ ...cur, theme: value }));
                  applyTheme(value);
                }}
                style={{
                  padding: "16px 12px",
                  borderRadius: "10px",
                  border: active ? "1.5px solid var(--text-primary)" : "1px solid var(--border-color)",
                  background: active ? "var(--bg-subtle)" : "var(--bg-surface)",
                  color: "var(--text-primary)",
                  cursor: "pointer",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "6px",
                  fontFamily: "inherit",
                  fontSize: "13px",
                  fontWeight: active ? 600 : 500,
                }}
              >
                <Icon size={18} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <label className="settings-check-row" style={{ marginTop: "8px" }}>
        <input
          type="checkbox"
          checked={Boolean(appearance.compactMode)}
          onChange={(e) => setAppearance({ ...appearance, compactMode: e.target.checked })}
        />
        <span>Compact density (tighter cards and table rows)</span>
      </label>

      {feedback.section === "appearance" && <AlertBox msg={feedback.msg} type={feedback.type} />}

      <button type="button" className="btn-primary" onClick={handleSaveAppearance} style={{ display: "inline-flex", alignItems: "center", gap: "8px", marginTop: "18px" }}>
        <Save size={14} /> Save Appearance
      </button>
    </div>
  );

  const renderExpensePreferences = () => (
    <div className="settings-card">
      <div className="settings-card-head">
        <div className="settings-card-head-left">
          <div className="settings-card-icon"><DollarSign size={18} /></div>
          <div>
            <div className="settings-kicker">Workflow</div>
            <div className="settings-title">Expense Preferences</div>
          </div>
        </div>
      </div>

      <div className="settings-grid-2">
        <div className="input-group">
          <label>Default Expense Category</label>
          <select value={expensePrefs.defaultExpenseCategory} onChange={(e) => setExpensePrefs({ ...expensePrefs, defaultExpenseCategory: e.target.value })}>
            <option value="">Auto-select first</option>
            {categories.filter((c) => c.type === "EXPENSE").map((c) => (
              <option key={c.categoryId} value={c.categoryName}>{c.categoryName}</option>
            ))}
          </select>
        </div>

        <div className="input-group">
          <label>Default Payment Method</label>
          <select value={expensePrefs.defaultPaymentMethod} onChange={(e) => setExpensePrefs({ ...expensePrefs, defaultPaymentMethod: e.target.value })}>
            <option value="UPI">UPI / QR</option>
            <option value="CREDIT_CARD">Credit Card</option>
            <option value="DEBIT_CARD">Debit Card</option>
            <option value="BANK_TRANSFER">Bank Transfer</option>
            <option value="CASH">Cash</option>
            <option value="WALLET">Digital Wallet</option>
          </select>
        </div>
      </div>

      <div className="settings-grid-2">
        <label className="settings-check-row">
          <input
            type="checkbox"
            checked={Boolean(expensePrefs.rememberLastCategory)}
            onChange={(e) => setExpensePrefs({ ...expensePrefs, rememberLastCategory: e.target.checked })}
          />
          <span>Remember last-used category</span>
        </label>
        <label className="settings-check-row">
          <input
            type="checkbox"
            checked={Boolean(expensePrefs.showCategoryIcons)}
            onChange={(e) => setExpensePrefs({ ...expensePrefs, showCategoryIcons: e.target.checked })}
          />
          <span>Show category icons</span>
        </label>
      </div>

      {feedback.section === "expensePrefs" && <AlertBox msg={feedback.msg} type={feedback.type} />}

      <button
        type="button"
        className="btn-primary"
        onClick={() => {
          setStoredPrefs("okane_expense_prefs", expensePrefs);
          showMsg("expensePrefs", "success", "Expense preferences saved.");
        }}
        style={{ display: "inline-flex", alignItems: "center", gap: "8px", marginTop: "18px" }}
      >
        <Save size={14} /> Save Preferences
      </button>
    </div>
  );

  const renderDashboardPreferences = () => (
    <div className="settings-card">
      <div className="settings-card-head">
        <div className="settings-card-head-left">
          <div className="settings-card-icon"><Grid size={18} /></div>
          <div>
            <div className="settings-kicker">Overview</div>
            <div className="settings-title">Dashboard Preferences</div>
          </div>
        </div>
      </div>

      <div className="settings-grid-2" style={{ marginBottom: "16px" }}>
        {[
          ["showBalance", "Show Total Balance card"],
          ["showIncome", "Show Total Income card"],
          ["showExpenses", "Show Total Expenses card"],
          ["showSavings", "Show Net Savings card"],
        ].map(([key, label]) => (
          <label key={key} className="settings-check-row">
            <input
              type="checkbox"
              checked={Boolean(dashboardPrefs[key])}
              onChange={(e) => setDashboardPrefs({ ...dashboardPrefs, [key]: e.target.checked })}
            />
            <span>{label}</span>
          </label>
        ))}
      </div>

      <div className="settings-grid-2">
        <div className="input-group">
          <label>Default Period</label>
          <select value={dashboardPrefs.defaultDashboardPeriod} onChange={(e) => setDashboardPrefs({ ...dashboardPrefs, defaultDashboardPeriod: e.target.value })}>
            <option value="This Month">This Month</option>
            <option value="Last Month">Last Month</option>
          </select>
        </div>
        <div className="input-group">
          <label>Recent Transactions Count</label>
          <select value={dashboardPrefs.recentTransactionsCount} onChange={(e) => setDashboardPrefs({ ...dashboardPrefs, recentTransactionsCount: Number(e.target.value) })}>
            <option value={4}>4 entries</option>
            <option value={6}>6 entries</option>
            <option value={10}>10 entries</option>
          </select>
        </div>
      </div>

      {feedback.section === "dashboardPrefs" && <AlertBox msg={feedback.msg} type={feedback.type} />}

      <button
        type="button"
        className="btn-primary"
        onClick={() => {
          setStoredPrefs("okane_dashboard_prefs", dashboardPrefs);
          showMsg("dashboardPrefs", "success", "Dashboard preferences saved and applied.");
        }}
        style={{ display: "inline-flex", alignItems: "center", gap: "8px", marginTop: "18px" }}
      >
        <Save size={14} /> Save Preferences
      </button>
    </div>
  );

  const renderPrivacy = () => (
    <div className="settings-card">
      <div className="settings-card-head">
        <div className="settings-card-head-left">
          <div className="settings-card-icon"><FileText size={18} /></div>
          <div>
            <div className="settings-kicker">Data</div>
            <div className="settings-title">Data & Privacy</div>
          </div>
        </div>
      </div>

      <div style={{ marginBottom: "20px" }}>
        <div className="settings-kicker" style={{ marginBottom: "8px" }}>Export Your Data</div>
        <div className="settings-grid-3">
          {["CSV", "Excel", "PDF"].map((format) => (
            <button
              key={format}
              type="button"
              className="btn-secondary"
              disabled={busyAction !== ""}
              onClick={() => handleExport(format)}
              style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", padding: "10px" }}
            >
              <Download size={14} /> {busyAction === format ? "Exporting…" : format}
            </button>
          ))}
        </div>
      </div>

      <div style={{ marginBottom: "20px", paddingBottom: "20px", borderBottom: "1px solid var(--border-color)" }}>
        <div className="settings-kicker" style={{ marginBottom: "6px" }}>Import Transactions (CSV)</div>
        <div style={{ fontSize: "12px", color: "var(--text-muted)", marginBottom: "10px" }}>
          Upload a CSV containing <code>Title</code> and <code>Amount</code> columns (optional: <code>Type</code>, <code>Category</code>, <code>Date</code>, <code>Payment Method</code>).
        </div>
        <label className="btn-secondary" style={{ display: "inline-flex", alignItems: "center", gap: "6px", cursor: "pointer" }}>
          <Upload size={14} /> {busyAction === "import" ? "Importing…" : "Choose CSV File"}
          <input ref={fileInputRef} type="file" accept=".csv" onChange={handleCsvImport} style={{ display: "none" }} />
        </label>
      </div>

      <div className="settings-grid-2" style={{ marginBottom: "18px" }}>
        <label className="settings-check-row">
          <input
            type="checkbox"
            checked={Boolean(dataSharingPrefs.analyticsData)}
            onChange={(e) => {
              const next = { ...dataSharingPrefs, analyticsData: e.target.checked };
              setDataSharingPrefs(next);
              setStoredPrefs("okane_privacy_prefs", next);
            }}
          />
          <span>Share anonymous usage diagnostics</span>
        </label>
        <label className="settings-check-row">
          <input
            type="checkbox"
            checked={Boolean(dataSharingPrefs.personalizationData)}
            onChange={(e) => {
              const next = { ...dataSharingPrefs, personalizationData: e.target.checked };
              setDataSharingPrefs(next);
              setStoredPrefs("okane_privacy_prefs", next);
            }}
          />
          <span>Personalized financial insights</span>
        </label>
      </div>

      <div className="settings-grid-2">
        <button type="button" className="btn-secondary" disabled={busyAction !== ""} onClick={handleDownloadBackup} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", padding: "10px" }}>
          <Download size={14} /> {busyAction === "backup" ? "Preparing…" : "Download JSON Backup"}
        </button>
        <button type="button" className="btn-secondary" onClick={handleClearCache} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", padding: "10px" }}>
          <Trash2 size={14} /> Clear Local Display Cache
        </button>
      </div>

      {feedback.section === "privacy" && <AlertBox msg={feedback.msg} type={feedback.type} />}

      <div className="settings-danger-box">
        <AlertCircle size={16} style={{ color: "var(--color-expense)", flexShrink: 0, marginTop: "2px" }} />
        <div>
          <div style={{ fontSize: "12.5px", fontWeight: 600, color: "var(--color-expense)" }}>Account Removal</div>
          <div style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "2px" }}>
            To permanently delete your account and all financial records, export a backup above and contact your workspace administrator.
          </div>
        </div>
      </div>
    </div>
  );

  const renderSupport = () => (
    <div className="settings-card">
      <div className="settings-card-head">
        <div className="settings-card-head-left">
          <div className="settings-card-icon"><HelpCircle size={18} /></div>
          <div>
            <div className="settings-kicker">Help</div>
            <div className="settings-title">Support & Information</div>
          </div>
        </div>
      </div>

      <div className="settings-grid-2" style={{ marginBottom: "16px" }}>
        {[
          { label: "Financial Overview Guide", action: () => navigate("/how-it-works") },
          { label: "Feature Documentation", action: () => navigate("/features") },
          { label: "About Okane", action: () => navigate("/about") },
          { label: "Notifications Inbox", action: () => navigate("/notifications") },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            className="btn-secondary"
            onClick={item.action}
            style={{ padding: "12px 14px", textAlign: "left" }}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="settings-tile">
        <div className="settings-kicker">Application Version</div>
        <div style={{ fontSize: "13px", fontWeight: 600, color: "var(--text-primary)", marginTop: "2px" }}>
          Okane Personal Finance Suite · v2.0
        </div>
      </div>
    </div>
  );

  return (
    <div className="settings-page">
      <aside className="settings-sidebar" aria-label="Settings navigation">
        <div className="settings-sidebar-label">Settings</div>
        {SECTIONS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            className={`settings-nav-btn${activeSection === id ? " active" : ""}`}
            onClick={() => { setActiveSection(id); clearMsg(); }}
          >
            <Icon size={15} />
            <span>{label}</span>
          </button>
        ))}
      </aside>

      <div className="settings-content">
        {activeSection === "profile" && renderProfile()}
        {activeSection === "security" && renderSecurity()}
        {activeSection === "notifications" && renderNotifications()}
        {activeSection === "appearance" && renderAppearance()}
        {activeSection === "expensePrefs" && renderExpensePreferences()}
        {activeSection === "dashboardPrefs" && renderDashboardPreferences()}
        {activeSection === "privacy" && renderPrivacy()}
        {activeSection === "support" && renderSupport()}
      </div>
    </div>
  );
}

export default Profile;

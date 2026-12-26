import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { NavLink, Outlet, useLocation, useNavigate, Link } from "react-router-dom";
import {
  ArrowLeftRight,
  BarChart2,
  CalendarDays,
  ChevronDown,
  CreditCard,
  DollarSign,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  Menu,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Repeat2,
  Send,
  Settings,
  Tag,
  Target,
  X,
} from "lucide-react";
import logo from "../assets/logo.png";
import API from "../api";
import AddTransactionModal from "./AddTransactionModal";
import NotificationBell from "./NotificationBell";
import ExportDropdown from "./ExportDropdown";
import { notificationApi } from "../services/notificationApi";
import { applyTheme, emitDataChanged, getStoredPrefs, PREFS_CHANGED_EVENT } from "../utils/finance";
import "./ProtectedLayout.css";

const PAGE_META = {
  "/dashboard":     { crumb: "Dashboard", heading: "Financial Overview"         },
  "/transactions":  { crumb: "Finance",   heading: "Transactions Ledger"        },
  "/reports":       { crumb: "Finance",   heading: "Analytics & Reports"        },
  "/calendar":      { crumb: "Finance",   heading: "Financial Calendar"          },
  "/savings":       { crumb: "Finance",   heading: "Savings Goals"              },
  "/budgets":       { crumb: "Finance",   heading: "Budget Management"          },
  "/subscriptions": { crumb: "Finance",   heading: "Recurring & Subscriptions"  },
  "/categories":    { crumb: "More",      heading: "Expense Categories"         },
  "/insights":      { crumb: "More",      heading: "Financial Insights"         },
  "/financial":     { crumb: "More",      heading: "Financial Preferences"      },
  "/profile":       { crumb: "Account",   heading: "Settings & Preferences"     },
  "/notifications": { crumb: "Account",   heading: "Notifications"              },
};

/* Tabs before "More" */
const NAV_TABS_LEFT = [
  { to: "/dashboard",     icon: LayoutDashboard, label: "Overview"      },
  { to: "/transactions",  icon: ArrowLeftRight,  label: "Transactions"  },
  { to: "/reports",       icon: BarChart2,        label: "Analytics"     },
  { to: "/calendar",      icon: CalendarDays,    label: "Calendar"      },
  { to: "/savings",       icon: Target,           label: "Goals"         },
  { to: "/budgets",       icon: CreditCard,       label: "Budgets"       },
  { to: "/subscriptions", icon: Repeat2,          label: "Recurring"     },
];

/* Items inside the "More" dropdown */
const MORE_ITEMS = [
  { to: "/categories", icon: Tag,         label: "Categories",            sub: "Manage expense & income categories" },
  { to: "/insights",   icon: Lightbulb,   label: "Insights",              sub: "Smart analysis of your finances"   },
  { to: "/financial",  icon: DollarSign,  label: "Financial Preferences", sub: "Currency, budget & format settings" },
];

/* All tabs used by mobile drawer (flat list) */
const ALL_NAV = [
  ...NAV_TABS_LEFT,
  { to: "/profile", icon: Settings, label: "Settings" },
  ...MORE_ITEMS,
];

function ProtectedLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncLabel, setSyncLabel] = useState("Last synced just now");
  const [addTxOpen, setAddTxOpen] = useState(false);
  const [addTxType, setAddTxType] = useState("EXPENSE");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef(null);
  const moreDropdownRef = useRef(null);
  const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0 });

  // Position the portal dropdown under the More button
  const openMore = () => {
    if (moreRef.current) {
      const rect = moreRef.current.getBoundingClientRect();
      setDropdownPos({ top: rect.bottom + 4, left: rect.left });
    }
    setMoreOpen((o) => !o);
  };

  // Close More dropdown on outside click — ignore clicks inside the portal dropdown
  useEffect(() => {
    if (!moreOpen) return;
    const handler = (e) => {
      const clickedButton = moreRef.current && moreRef.current.contains(e.target);
      const clickedDropdown = moreDropdownRef.current && moreDropdownRef.current.contains(e.target);
      if (!clickedButton && !clickedDropdown) setMoreOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [moreOpen]);

  const [avatarUrl, setAvatarUrl] = useState(() => localStorage.getItem("okane_avatar") || null);

  // Sync theme & compact preference on <html> element
  useEffect(() => {
    const syncAppearance = () => {
      const savedTheme = localStorage.getItem("theme") || user?.themePreference || "light";
      applyTheme(savedTheme);
      const appearance = getStoredPrefs("okane_appearance_prefs", { compactMode: false });
      document.documentElement.setAttribute("data-compact", appearance.compactMode ? "true" : "false");
      setAvatarUrl(localStorage.getItem("okane_avatar") || null);
    };
    syncAppearance();
    window.addEventListener(PREFS_CHANGED_EVENT, syncAppearance);
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    const onMq = () => syncAppearance();
    mq?.addEventListener?.("change", onMq);
    return () => {
      window.removeEventListener(PREFS_CHANGED_EVENT, syncAppearance);
      mq?.removeEventListener?.("change", onMq);
    };
  }, [user]);

  const fetchUser = useCallback(async () => {
    try {
      const response = await API.get("/users/profile");
      setUser(response.data);
    } catch {
      localStorage.removeItem("token");
      navigate("/signin");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/signin");
      return;
    }

    fetchUser();
  }, [fetchUser, navigate]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/");
  };

  const handleSync = async () => {
    setSyncLabel("Syncing...");
    await Promise.allSettled([
      notificationApi.syncStatus(),
      fetchUser(),
    ]);
    emitDataChanged();
    window.setTimeout(() => setSyncLabel("Last synced just now"), 600);
  };

  const initials =
    user?.fullName
      ?.split(" ")
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "U";

  const displayName = user?.fullName || "User";
  const meta = PAGE_META[location.pathname] || PAGE_META["/dashboard"];

  if (loading) {
    return (
      <div className="app-loading-screen">
        <div className="app-loading-spinner" />
        <span>Loading Okane Financial Suite...</span>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      <header className="app-header">
        <div className="header-row primary-row">
          <button
            className="mobile-menu-toggle"
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-label={mobileMenuOpen ? "Close dashboard navigation" : "Open dashboard navigation"}
            aria-expanded={mobileMenuOpen}
            aria-controls="dashboard-mobile-navigation"
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>

          <Link to="/dashboard" className="brand-link">
            <img src={logo} alt="Okane" className="brand-logo" />
            <span className="brand-text">Okane</span>
          </Link>

          <div className="header-spacer" />

          <div className="action-bar desktop-only">
            <button
              type="button"
              className="action-btn-primary expense"
              onClick={() => {
                setAddTxType("EXPENSE");
                setAddTxOpen(true);
              }}
            >
              <Plus size={15} /> Add Expense
            </button>
            <button
              type="button"
              className="action-btn-primary income"
              onClick={() => {
                setAddTxType("INCOME");
                setAddTxOpen(true);
              }}
            >
              <Send size={15} /> Add Income
            </button>
            <ExportDropdown currency={user?.currency} />
            <button type="button" className="action-btn-secondary" onClick={handleSync}>
              <RefreshCw size={15} /> Sync
            </button>
          </div>

          <div className="header-divider desktop-only" />

          <NotificationBell />

          <button className="user-button" type="button" onClick={() => navigate("/profile")}>
            <span className="avatar">
              {avatarUrl
                ? <img src={avatarUrl} alt="avatar" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: "50%" }} />
                : initials}
            </span>
            <span className="user-copy desktop-only">
              <strong>{displayName}</strong>
              <small>{user?.occupation || "Personal Plan"}</small>
            </span>
          </button>

          <button className="logout-button" type="button" onClick={handleLogout} title="Sign out">
            <LogOut size={18} />
          </button>
        </div>

        {/* Desktop Navigation Tabs */}
        <nav className="header-row tab-row desktop-only" aria-label="Dashboard navigation">
          {NAV_TABS_LEFT.map(({ to, icon: Icon, label }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `nav-tab${isActive ? " active" : ""}`}>
              <Icon size={16} />
              {label}
            </NavLink>
          ))}

          <NavLink to="/profile" className={({ isActive }) => `nav-tab${isActive ? " active" : ""}`}>
            <Settings size={16} />
            Settings
          </NavLink>

          {/* More dropdown */}
          <div className="nav-more-wrap" ref={moreRef}>
            <button
              type="button"
              className={`nav-tab nav-more-btn${moreOpen ? " active" : ""}${MORE_ITEMS.some(m => location.pathname === m.to) ? " active" : ""}`}
              onClick={openMore}
              aria-haspopup="true"
              aria-expanded={moreOpen}
            >
              <MoreHorizontal size={16} />
              More
              <ChevronDown size={11} className={`nav-more-chevron${moreOpen ? " open" : ""}`} />
            </button>
          </div>
        </nav>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="mobile-drawer-overlay" onClick={() => setMobileMenuOpen(false)}>
            <nav id="dashboard-mobile-navigation" className="mobile-drawer" aria-label="Dashboard navigation" onClick={(e) => e.stopPropagation()}>
              <div className="drawer-header">
                <span className="drawer-title">Navigation</span>
                <button type="button" onClick={() => setMobileMenuOpen(false)} className="drawer-close-btn" aria-label="Close navigation menu">
                  <X size={18} />
                </button>
              </div>

              <div className="drawer-actions">
                <button
                  type="button"
                  className="mobile-act-btn expense"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setAddTxType("EXPENSE");
                    setAddTxOpen(true);
                  }}
                >
                  <Plus size={16} /> Add Expense
                </button>
                <button
                  type="button"
                  className="mobile-act-btn income"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setAddTxType("INCOME");
                    setAddTxOpen(true);
                  }}
                >
                  <Send size={16} /> Add Income
                </button>
              </div>

              <div className="drawer-tools">
                <ExportDropdown currency={user?.currency} />
                <button type="button" className="mobile-tool-btn" onClick={() => {
                  setMobileMenuOpen(false);
                  handleSync();
                }}>
                  <RefreshCw size={15} /> Sync
                </button>
              </div>

              <div className="drawer-nav-list">
                {ALL_NAV.map(({ to, icon: Icon, label }) => (
                  <NavLink
                    key={to}
                    to={to}
                    className={({ isActive }) => `mobile-nav-link${isActive ? " active" : ""}`}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <Icon size={18} />
                    <span>{label}</span>
                  </NavLink>
                ))}
              </div>

              <button type="button" className="mobile-logout-btn" onClick={handleLogout}>
                <LogOut size={17} /> Sign out
              </button>
            </nav>
          </div>
        )}
      </header>

      <main className="main-content">
        <section className="page-title-area">
          <div>
            <div className="page-breadcrumb">{meta.crumb}</div>
            <h1 className="page-heading-title">{meta.heading}</h1>
          </div>
          <div className="sync-badge">
            <span className="live-dot" />
            {syncLabel}
          </div>
        </section>

        <section className="content-body">
          <Outlet context={{ user, fetchUser }} />
        </section>
      </main>

      <AddTransactionModal
        isOpen={addTxOpen}
        onClose={() => setAddTxOpen(false)}
        onSuccess={() => { setAddTxOpen(false); emitDataChanged(); }}
        defaultType={addTxType}
      />

      {/* More dropdown — rendered in a portal so it escapes the header stacking context */}
      {moreOpen && createPortal(
        <div
          ref={moreDropdownRef}
          className="nav-more-dropdown"
          role="menu"
          style={{ position: "fixed", top: dropdownPos.top, left: dropdownPos.left }}
        >
          {MORE_ITEMS.map(({ to, icon: Icon, label, sub }) => (
            <button
              key={to}
              type="button"
              role="menuitem"
              className={`nav-more-item${location.pathname === to ? " active" : ""}`}
              onClick={() => { setMoreOpen(false); navigate(to); }}
            >
              <span className="nav-more-item-icon">
                <Icon size={15} />
              </span>
              <span className="nav-more-item-copy">
                <span className="nav-more-item-label">{label}</span>
                <span className="nav-more-item-sub">{sub}</span>
              </span>
            </button>
          ))}
        </div>,
        document.body
      )}
    </div>
  );
}

export default ProtectedLayout;

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, Sparkles, AlertCircle } from "lucide-react";
import logo from "../assets/logo.png";
import API from "../api";
import "./Onboarding.css";

/* ─────────────────────────────────────
   CONSTANTS
───────────────────────────────────── */
const TOTAL_STEPS = 5;

const OCCUPATIONS = [
  "Salaried", "Self-employed", "Freelancer",
  "Student", "Business Owner", "Investor",
  "Homemaker", "Retired", "Other",
];

const INCOME_SOURCES = [
  "Salary", "Freelance", "Business", "Rental", "Investments", "Other",
];

const FINANCIAL_GOALS = [
  { id: "emergency", emoji: "🛡️", name: "Emergency Fund",   desc: "3–6 months of expenses" },
  { id: "vacation",  emoji: "✈️", name: "Dream Vacation",    desc: "Save for travel"        },
  { id: "home",      emoji: "🏠", name: "Buy a Home",        desc: "Down payment savings"   },
  { id: "car",       emoji: "🚗", name: "Buy a Vehicle",     desc: "Wheels goal"            },
  { id: "education", emoji: "🎓", name: "Education Fund",    desc: "Tuition or upskilling"  },
  { id: "retire",    emoji: "🌴", name: "Retire Early",      desc: "Financial freedom"      },
  { id: "debtfree",  emoji: "💳", name: "Become Debt-Free", desc: "Clear all loans"        },
];

const DEFAULT_INCOME_CATS  = ["Salary", "Freelance", "Business", "Rental", "Dividends", "Gift", "Refund"];
const DEFAULT_EXPENSE_CATS = ["Food", "Rent", "Transport", "Utilities", "Shopping", "Health", "Entertainment", "Education", "Insurance"];

const SAVINGS_GOAL_TYPES = [
  { id: "emergency", emoji: "🛡️", name: "Emergency Fund" },
  { id: "travel",    emoji: "✈️", name: "Travel"          },
  { id: "home",      emoji: "🏠", name: "Home"            },
  { id: "car",       emoji: "🚗", name: "Vehicle"         },
  { id: "education", emoji: "🎓", name: "Education"       },
  { id: "gadget",    emoji: "💻", name: "Gadget"          },
  { id: "wedding",   emoji: "💍", name: "Wedding"         },
  { id: "baby",      emoji: "👶", name: "Baby Fund"       },
  { id: "custom",    emoji: "⭐", name: "Custom Goal"     },
];

const STEP_TITLES = [
  "", "Get Started", "Your Preferences", "Your Profile",
  "Financial Goals", "You're Ready!",
];

/* ─────────────────────────────────────
   COMPONENT
───────────────────────────────────── */
export default function Onboarding() {
  const navigate = useNavigate();
  const [step,   setStep]   = useState(1);
  const [saving, setSaving] = useState(false);
  const [error,  setError]  = useState("");

  /* ── state ── */
  const [prefs, setPrefs] = useState({
    currency: "INR",
    country:  "India",
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  });

  const [profile, setProfile] = useState({
    fullName: "", occupation: "", monthlyIncome: "", incomeSource: "",
  });

  const [goals, setGoals] = useState([]);

  const [incomeCats,       setIncomeCats]       = useState(DEFAULT_INCOME_CATS);
  const [expenseCats,      setExpenseCats]      = useState(DEFAULT_EXPENSE_CATS);
  const [customIncTag,     setCustomIncTag]     = useState("");
  const [customExpTag,     setCustomExpTag]     = useState("");
  const [selectedIncome,   setSelectedIncome]   = useState([...DEFAULT_INCOME_CATS]);
  const [selectedExpense,  setSelectedExpense]  = useState([...DEFAULT_EXPENSE_CATS]);

  const [savingsGoal, setSavingsGoal] = useState({
    type: "", name: "", targetAmount: "", deadline: "",
  });

  /* ── helpers ── */
  const pct = Math.round(((step - 1) / (TOTAL_STEPS - 1)) * 100);

  const toggleArr = (arr, setArr, val) =>
    setArr(arr.includes(val) ? arr.filter(x => x !== val) : [...arr, val]);

  const toggleGoal = (id) =>
    setGoals(g => g.includes(id) ? g.filter(x => x !== id) : [...g, id]);

  const next = () => { setError(""); setStep(s => Math.min(s + 1, TOTAL_STEPS)); };
  const back = () => { setError(""); setStep(s => Math.max(s - 1, 1)); };
  const skip = () => navigate("/dashboard");

  /* ── finish ── */
  const finish = async () => {
    setSaving(true);
    setError("");
    try {
      /* 1. Complete onboarding via dedicated endpoint */
      const res = await API.put("/users/onboarding", {
        currency:    prefs.currency,
        country:     prefs.country,
        fullName:    profile.fullName || undefined,
        occupation:  profile.occupation || undefined,
        monthlyIncome: profile.monthlyIncome ? Number(profile.monthlyIncome) : undefined,
        financialGoals: goals.length > 0 ? goals : undefined,
      });
      if (res?.data) {
        localStorage.setItem("user", JSON.stringify(res.data));
      }

      /* Categories and Savings Goals can be set up from the dashboard */
      navigate("/dashboard");
    } catch (e) {
      console.error(e);
      setError("Something went wrong — you can still go to the dashboard.");
    } finally {
      setSaving(false);
    }
  };

  /* ── Step 1: Welcome ── */
  const renderStep1 = () => (
    <>
      <div className="ob-finish-icon" style={{ background: "#1a1a1a" }}>🎉</div>
      <div className="ob-card-title" style={{ textAlign: "center" }}>Welcome to Okane</div>
      <div className="ob-card-sub"   style={{ textAlign: "center" }}>
        Let's take 2 minutes to personalise your financial workspace.
      </div>
      <div className="ob-pills">
        {[
          { icon: "📊", title: "Smart Budgeting",   desc: "Set limits and stay on track every month."        },
          { icon: "🎯", title: "Goal Tracking",      desc: "Visualise and achieve your savings targets."     },
          { icon: "📈", title: "Insightful Reports", desc: "Understand spending patterns at a glance."       },
        ].map(p => (
          <div className="ob-pill" key={p.title}>
            <div className="ob-pill-icon">{p.icon}</div>
            <div>
              <div style={{ fontWeight: "600", fontSize: "13px", color: "#1a1a1a", marginBottom: "2px" }}>{p.title}</div>
              <div style={{ fontSize: "11px", color: "#aaa" }}>{p.desc}</div>
            </div>
          </div>
        ))}
      </div>
    </>
  );

  /* ── Step 2: Preferences ── */
  const renderStep2 = () => (
    <>
      <div className="ob-card-title">Personal Preferences</div>
      <div className="ob-card-sub">Help us tailor Okane to your region and currency.</div>

      <div className="ob-2col">
        <div className="ob-field">
          <label className="ob-label">Currency</label>
          <select className="ob-select" value={prefs.currency}
            onChange={e => setPrefs({ ...prefs, currency: e.target.value })}>
            <option value="INR">₹ INR — Indian Rupee</option>
            <option value="USD">$ USD — US Dollar</option>
            <option value="EUR">€ EUR — Euro</option>
            <option value="GBP">£ GBP — British Pound</option>
            <option value="JPY">¥ JPY — Japanese Yen</option>
          </select>
        </div>
        <div className="ob-field">
          <label className="ob-label">Country</label>
          <select className="ob-select" value={prefs.country}
            onChange={e => setPrefs({ ...prefs, country: e.target.value })}>
            {["India","United States","United Kingdom","Germany","Japan","Canada","Australia","Singapore","UAE","Other"]
              .map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>

      <div className="ob-field">
        <label className="ob-label">Timezone <span className="optional">(auto-detected)</span></label>
        <input className="ob-input" value={prefs.timezone}
          onChange={e => setPrefs({ ...prefs, timezone: e.target.value })} />
      </div>
    </>
  );

  /* ── Step 3: Financial Profile ── */
  const renderStep3 = () => (
    <>
      <div className="ob-card-title">Financial Profile</div>
      <div className="ob-card-sub">Tell us a bit about yourself and your income.</div>

      <div className="ob-field">
        <label className="ob-label">Full Name</label>
        <input className="ob-input" type="text" placeholder="e.g. Arjun Sharma"
          value={profile.fullName}
          onChange={e => setProfile({ ...profile, fullName: e.target.value })} />
      </div>

      <div className="ob-field">
        <label className="ob-label">Occupation</label>
        <div className="ob-btn-grid">
          {OCCUPATIONS.map(o => (
            <button key={o}
              className={`ob-choice-btn ${profile.occupation === o ? "selected" : ""}`}
              onClick={() => setProfile({ ...profile, occupation: o })}>
              {o}
            </button>
          ))}
        </div>
      </div>

      <div className="ob-2col" style={{ marginTop: "18px" }}>
        <div className="ob-field">
          <label className="ob-label">Monthly Income <span className="optional">(optional)</span></label>
          <input className="ob-input" type="number" placeholder="e.g. 80000"
            value={profile.monthlyIncome}
            onChange={e => setProfile({ ...profile, monthlyIncome: e.target.value })} />
        </div>
        <div className="ob-field">
          <label className="ob-label">Primary Income Source</label>
          <select className="ob-select" value={profile.incomeSource}
            onChange={e => setProfile({ ...profile, incomeSource: e.target.value })}>
            <option value="">Select…</option>
            {INCOME_SOURCES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>
    </>
  );

  /* ── Step 4: Goals ── */
  const renderStep4 = () => (
    <>
      <div className="ob-card-title">Financial Goals</div>
      <div className="ob-card-sub">Select all that apply — you can change these later.</div>
      <div className="ob-toggle-grid">
        {FINANCIAL_GOALS.map(g => (
          <button key={g.id}
            className={`ob-toggle-card ${goals.includes(g.id) ? "selected" : ""}`}
            onClick={() => toggleGoal(g.id)}>
            <span className="otc-emoji">{g.emoji}</span>
            <div className="otc-text">
              <div className="otc-name">{g.name}</div>
              <div className="otc-desc">{g.desc}</div>
            </div>
            <div className="otc-check" />
          </button>
        ))}
      </div>
    </>
  );

  /* ── Step 5: Finish ── */
  const renderStep5 = () => {
    const sym = { USD: "$", EUR: "€", GBP: "£", JPY: "¥" }[prefs.currency] || "₹";
    return (
      <>
        <div className="ob-finish-hero">
          <div className="ob-finish-icon">✓</div>
          <h2>You're all set!</h2>
          <p>Your Okane workspace is personalised and ready to use.</p>
        </div>

        <div className="ob-summary-grid">
          <div className="ob-summary-item">
            <div className="ob-si-label">Currency</div>
            <div className="ob-si-value">{sym} {prefs.currency}</div>
          </div>
          <div className="ob-summary-item">
            <div className="ob-si-label">Country</div>
            <div className="ob-si-value">{prefs.country}</div>
          </div>
          {profile.fullName && (
            <div className="ob-summary-item">
              <div className="ob-si-label">Name</div>
              <div className="ob-si-value">{profile.fullName}</div>
            </div>
          )}
          {profile.occupation && (
            <div className="ob-summary-item">
              <div className="ob-si-label">Occupation</div>
              <div className="ob-si-value">{profile.occupation}</div>
            </div>
          )}
          <div className="ob-summary-item">
            <div className="ob-si-label">Goals Selected</div>
            <div className="ob-si-value">{goals.length} goal{goals.length !== 1 ? "s" : ""}</div>
          </div>
        </div>

        <div className="ob-pro-tip">
          <div className="ob-pro-tip-tag">✦ Pro Tip</div>
          <div className="ob-pro-tip-text">
            From your dashboard, you can set up spending categories and savings goals.
            Log your first transaction to start building your spending history.
          </div>
        </div>
      </>
    );
  };

  /* ── step map ── */
  const steps = [
    renderStep1,
    renderStep2,
    renderStep3,
    renderStep4,
    renderStep5,
  ];

  const isLast = step === TOTAL_STEPS;

  return (
    <div className="ob-page">

      {/* Top bar */}
      <div className="ob-topbar">
        <div className="ob-brand">
          <img src={logo} alt="Okane" />
          <span className="ob-brand-name">Okane</span>
        </div>
        <button className="ob-skip" onClick={skip}>Skip setup →</button>
      </div>

      {/* Progress */}
      <div className="ob-progress-wrap">
        <div className="ob-progress-header">
          <span className="ob-step-label">{STEP_TITLES[step]}</span>
          <span className="ob-step-count">Step {step} of {TOTAL_STEPS}</span>
        </div>
        <div className="ob-bar-track">
          <div className="ob-bar-fill" style={{ width: `${pct}%` }} />
        </div>
        <div className="ob-dots">
          {Array.from({ length: TOTAL_STEPS }, (_, i) => (
            <div key={i}
              className={`ob-dot ${i + 1 < step ? "done" : i + 1 === step ? "active" : ""}`}
            />
          ))}
      </div>
          </div>

      {/* Card */}
      <div className="ob-card-wrap">
        <div className="ob-card">
          <div className="ob-card-body">
            {error && (
              <div className="ob-error">
                <AlertCircle size={13} /> {error}
              </div>
            )}
            {steps[step - 1]()}
          </div>

          {/* Nav buttons */}
          <div className="ob-nav">
            {step > 1
              ? <button className="ob-btn-back" onClick={back}><ChevronLeft size={15} /> Back</button>
              : <div />
            }

            {isLast
              ? (
                <button className="ob-btn-next gold" onClick={finish} disabled={saving}>
                  {saving ? "Setting up…" : "Go to Dashboard"}
                  <Sparkles size={14} />
                </button>
              )
              : (
                <button className="ob-btn-next" onClick={next}>
                  Continue <ChevronRight size={15} />
                </button>
              )
            }
          </div>
        </div>
      </div>

    </div>
  );
}

import React, { useState, useEffect } from "react";
import "./LandingPage.css";
import "./LandingMotion.css";
import "./LandingScrollMotion.css";
import {
  ArrowRight, Sparkles, X, Play, Pause, Menu,
  LayoutDashboard, ArrowLeftRight, BarChart2, CreditCard, CalendarDays,
  
} from "lucide-react";
import { Link } from "react-router-dom";
import logo from "../../assets/logo.png";


const TOUR_CHAPTERS = [
  {
    id: 1,
    time: "0:00 - 0:10",
    title: "Financial Dashboard & Real-Time Overview",
    desc: "Get an immediate, high-level view of your entire net worth, total income, total expenses, and savings rate updated live.",
    icon: LayoutDashboard,
    preview: (
      <div className="tour-preview-card">
        <div className="tour-card-header">
          <span>Overview</span>
          <span className="tour-badge-live">● Live Backend Sync</span>
        </div>
        <div className="tour-stats-grid">
          <div className="tour-stat-item">
            <span className="label">Total Balance</span>
            <span className="val blue">₹4,25,800</span>
          </div>
          <div className="tour-stat-item">
            <span className="label">Monthly Income</span>
            <span className="val green">+₹1,20,000</span>
          </div>
          <div className="tour-stat-item">
            <span className="label">Monthly Expenses</span>
            <span className="val gold">−₹48,500</span>
          </div>
          <div className="tour-stat-item">
            <span className="label">Savings Rate</span>
            <span className="val green">59.6%</span>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 2,
    time: "0:10 - 0:22",
    title: "Interactive Charts & Category Breakdown",
    desc: "Analyze your daily spending trends with Recharts area curves and spending pie donuts across Food, Shopping, Transport, and Utilities.",
    icon: BarChart2,
    preview: (
      <div className="tour-preview-card">
        <div className="tour-card-header">
          <span>Spending Breakdown</span>
          <span className="tour-badge-tag">September 2026</span>
        </div>
        <div className="tour-chart-mock">
          <div className="tour-chart-bar-wrap">
            <div className="tour-bar-fill" style={{ height: "40%" }} />
            <div className="tour-bar-fill" style={{ height: "65%" }} />
            <div className="tour-bar-fill" style={{ height: "85%" }} />
            <div className="tour-bar-fill" style={{ height: "55%" }} />
            <div className="tour-bar-fill gold" style={{ height: "95%" }} />
          </div>
          <div className="tour-cat-chips">
            <span className="chip">🍜 Food (35%)</span>
            <span className="chip">🛍️ Shopping (25%)</span>
            <span className="chip">🚕 Transport (20%)</span>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 3,
    time: "0:22 - 0:35",
    title: "Transactions Ledger & Multi-Criteria Filtering",
    desc: "Instant search by keyword, filter by Income/Expense type, categories, and payment methods (UPI, Credit Card, Cash, NetBanking).",
    icon: ArrowLeftRight,
    preview: (
      <div className="tour-preview-card">
        <div className="tour-card-header">
          <span>Transactions Ledger</span>
          <span className="tour-badge-tag">Search & Filter</span>
        </div>
        <div className="tour-tx-rows">
          <div className="tour-tx-row">
            <span>🛒 Whole Foods Market</span>
            <span className="pm">UPI</span>
            <span className="exp">−₹3,450.00</span>
          </div>
          <div className="tour-tx-row">
            <span>💼 Monthly Salary Deposit</span>
            <span className="pm">BANK</span>
            <span className="inc">+₹1,20,000.00</span>
          </div>
          <div className="tour-tx-row">
            <span>⚡ Electricity & Utility Bill</span>
            <span className="pm">CARD</span>
            <span className="exp">−₹2,100.00</span>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 4,
    time: "0:35 - 0:45",
    title: "Cash Flow Analytics & One-Click CSV Export",
    desc: "Review annual cash flows, monthly breakdown tables, and download UTF-8 multi-sheet CSV reports formatted for Excel with one click.",
    icon: BarChart2,
    preview: (
      <div className="tour-preview-card">
        <div className="tour-card-header">
          <span>Analytics & Reports</span>
          <span className="tour-badge-live">📥 One-Click Export</span>
        </div>
        <div className="tour-reports-summary">
          <div className="rep-line"><span>Net Cash Flow (2026):</span> <strong>+₹7,15,500</strong></div>
          <div className="rep-line"><span>Total Export Records:</span> <strong>142 Transactions</strong></div>
          <div className="rep-btn-mock">📄 Export Full CSV Report</div>
        </div>
      </div>
    ),
  },
  {
    id: 5,
    time: "0:45 - 0:55",
    title: "Target Budgets & Color-Coded Progress",
    desc: "Set monthly target budgets and track consumption with color-coded warning bars (Green <80%, Yellow 80-100%, Red >100% over-budget).",
    icon: CreditCard,
    preview: (
      <div className="tour-preview-card">
        <div className="tour-card-header">
          <span>Monthly Target Budget</span>
          <span className="tour-badge-tag">72% Used</span>
        </div>
        <div className="tour-budget-bar-group">
          <div className="budget-meta">
            <span>Spent: ₹36,000</span>
            <span>Limit: ₹50,000</span>
          </div>
          <div className="budget-bar-track">
            <div className="budget-bar-fill" style={{ width: "72%" }} />
          </div>
          <div className="budget-status-msg">✓ On track — ₹14,000 budget remaining</div>
        </div>
      </div>
    ),
  },
  {
    id: 6,
    time: "0:55 - 1:00",
    title: "Subscriptions & Fixed Recurring Bills",
    desc: "Never miss a due date. Track fixed monthly subscriptions, rent, insurance, and recurring commitments with next due date alerts.",
    icon: CalendarDays,
    preview: (
      <div className="tour-preview-card">
        <div className="tour-card-header">
          <span>Recurring & Subscriptions</span>
          <span className="tour-badge-live">Active Reminders</span>
        </div>
        <div className="tour-sub-list">
          <div className="sub-row">
            <span>🏠 Apartment Rent</span>
            <span>Monthly</span>
            <strong>₹22,000</strong>
          </div>
          <div className="sub-row">
            <span>🎬 Netflix Subscription</span>
            <span>Monthly</span>
            <strong>₹649</strong>
          </div>
        </div>
      </div>
    ),
  },
];

function LandingPage() {
  const [tourOpen, setTourOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [currentChapterIndex, setCurrentChapterIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [mobileMenuOpen]);

  // 60-second video tour timer logic
  useEffect(() => {
    let interval = null;
    if (tourOpen && isPlaying) {
      interval = setInterval(() => {
        setSeconds((prev) => {
          if (prev >= 60) {
            setIsPlaying(false);
            return 60;
          }
          const nextSec = prev + 1;
          const nextIndex = Math.min(Math.floor(nextSec / 10), TOUR_CHAPTERS.length - 1);
          setCurrentChapterIndex(nextIndex);
          return nextSec;
        });
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [tourOpen, isPlaying]);

  useEffect(() => {
    const root = document.querySelector(".landing-page");
    if (!root) return undefined;

    const reveal = (element, direction = "up", delay = 0) => {
      element.dataset.motionReveal = "";
      element.dataset.motionFrom = direction;
      element.style.setProperty("--motion-delay", `${delay}ms`);
    };

    const hero = root.querySelector(".hero-copy");
    if (hero) Array.from(hero.children).forEach((element, index) => {
      reveal(element, "up", index * 90);
    });

    root.querySelectorAll(".story-intro").forEach((section) => {
      Array.from(section.children).forEach((element, index) => reveal(element, "up", index * 100));
    });

    root.querySelectorAll(".story-row").forEach((row) => {
      const reversed = row.classList.contains("reverse");
      const copy = row.querySelector(".story-copy");
      const visual = row.querySelector(".story-visual");
      if (copy) reveal(copy, reversed ? "right" : "left", 80);
      if (visual) {
        reveal(visual, reversed ? "left" : "right");
        visual.dataset.motionDepth = "";
      }
    });

    const performance = root.querySelector(".performance-section");
    if (performance) {
      Array.from(performance.children).forEach((element, index) => {
        reveal(element, "up", index * 75);
      });
      const panel = performance.querySelector(".performance-panel");
      if (panel) panel.dataset.motionDepth = "panel";
    }

    const finale = root.querySelector(".story-finale");
    if (finale) Array.from(finale.children).forEach((element, index) => {
      reveal(element, index === 3 ? "scale" : "up", index * 85);
    });

    root.querySelectorAll(".landing-footer-content > *").forEach((element, index) => {
      reveal(element, index === 0 ? "left" : "right", index * 120);
    });

    const revealElements = root.querySelectorAll("[data-motion-reveal]");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let observer;

    if (reducedMotion.matches || !("IntersectionObserver" in window)) {
      revealElements.forEach((element) => element.classList.add("motion-in-view"));
    } else {
      observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("motion-in-view");
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -7% 0px" });
      revealElements.forEach((element) => observer.observe(element));
    }

    root.classList.add("motion-ready");

    if (reducedMotion.matches) return () => observer?.disconnect();

    const depthElements = root.querySelectorAll("[data-motion-depth]");
    const updateScrollProgress = () => {
      const viewportHeight = window.innerHeight;
      depthElements.forEach((element) => {
        const bounds = element.getBoundingClientRect();
        const progress = Math.min(1, Math.max(0, (viewportHeight - bounds.top) / (viewportHeight + bounds.height)));
        element.style.setProperty("--scroll-progress", progress.toFixed(3));
      });
      root.classList.toggle("is-scrolled", window.scrollY > 12);
    };

    let frame = 0;
    const requestProgressUpdate = () => {
      if (!frame) {
        frame = window.requestAnimationFrame(() => {
          frame = 0;
          updateScrollProgress();
        });
      }
    };

    const pointerElements = root.querySelectorAll("[data-motion-depth]");
    const updatePointerTilt = (event) => {
      const bounds = event.currentTarget.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width - 0.5;
      const y = (event.clientY - bounds.top) / bounds.height - 0.5;
      event.currentTarget.style.setProperty("--pointer-rotate-x", `${-y * 3}deg`);
      event.currentTarget.style.setProperty("--pointer-rotate-y", `${x * 4}deg`);
    };
    const resetPointerTilt = (event) => {
      event.currentTarget.style.setProperty("--pointer-rotate-x", "0deg");
      event.currentTarget.style.setProperty("--pointer-rotate-y", "0deg");
    };

    pointerElements.forEach((element) => {
      element.addEventListener("pointermove", updatePointerTilt, { passive: true });
      element.addEventListener("pointerleave", resetPointerTilt, { passive: true });
    });
    window.addEventListener("scroll", requestProgressUpdate, { passive: true });
    window.addEventListener("resize", requestProgressUpdate, { passive: true });
    updateScrollProgress();

    return () => {
      observer?.disconnect();
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", requestProgressUpdate);
      window.removeEventListener("resize", requestProgressUpdate);
      pointerElements.forEach((element) => {
        element.removeEventListener("pointermove", updatePointerTilt);
        element.removeEventListener("pointerleave", resetPointerTilt);
      });
    };
  }, []);

  const handleOpenTour = () => {
    setSeconds(0);
    setCurrentChapterIndex(0);
    setIsPlaying(true);
    setTourOpen(true);
  };

  const handleChapterSelect = (idx) => {
    setCurrentChapterIndex(idx);
    setSeconds(idx * 10);
    setIsPlaying(true);
  };

  const currentChapter = TOUR_CHAPTERS[currentChapterIndex];
  const IconComponent = currentChapter.icon;

  return (
    <div className="landing-page">
      <header className="reference-header">
        <Link to="/" className="reference-brand" aria-label="Okane home">
          <img src={logo} alt="" />
          <span>Okane</span>
        </Link>
        <button
          type="button"
          className="landing-menu-toggle"
          aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileMenuOpen}
          aria-controls="landing-navigation"
          onClick={() => setMobileMenuOpen((open) => !open)}
        >
          {mobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
        <div className={`reference-navbar${mobileMenuOpen ? " is-open" : ""}`}>
          <nav id="landing-navigation" aria-label="Main navigation">
            <Link to="/features" onClick={() => setMobileMenuOpen(false)}>Features</Link>
            <Link to="/how-it-works" onClick={() => setMobileMenuOpen(false)}>How It Works</Link>
            <Link to="/about" onClick={() => setMobileMenuOpen(false)}>About Us</Link>
            <Link to="/signin" className="reference-register" onClick={() => setMobileMenuOpen(false)}>Sign In</Link>
          </nav>
        </div>
      </header>

      {/* ================= HERO ================= */}
      <section className="hero">
        <div className="hero-copy">
          <div className="badge">
            <span>An alternative to <strong>spreadsheets</strong></span>
          </div>

          <h1>Fast, private, realtime<br />financial clarity</h1>

          <p>
            Understand your money and how it moves through your life in realtime.
          </p>

          <div className="hero-buttons">
            <Link to="/signup">
              <button className="button-85">
                Register for free
                <ArrowRight size={18} />
              </button>
            </Link>

            <button className="secondary-btn" onClick={handleOpenTour}>
              <Play size={16} />
              See demo
            </button>
          </div>

          <div className="hero-proof">
            <span>No credit card required</span>
          </div>
        </div>
      </section>

      <main className="scroll-story">
        <section className="story-intro">
          <span className="story-eyebrow">A clearer way to move through money</span>
          <h2>See your financial life<br />from every angle.</h2>
          <p>Okane turns everyday transactions into a living picture of what is working, what is changing, and what comes next.</p>
        </section>

        <section className="story-row">
          <div className="story-visual story-activity">
            <div className="activity-date">Today</div>
            <div className="activity-card">
              <strong>Month in motion</strong>
              <span><i className="activity-dot green" />Salary received <b>+₹70,000</b></span>
              <span><i className="activity-dot gold" />Rent paid <b>-₹22,000</b></span>
              <span><i className="activity-dot coral" />Dining <b>-₹1,280</b></span>
              <small><ArrowRight size={12} /> 14 transactions this month</small>
            </div>
          </div>
          <div className="story-copy"><span className="story-number">01</span><h3>Follow your money from start to finish</h3><p>See how every rupee enters, moves through, and leaves your life. Income, bills, and daily choices stay connected in one simple timeline.</p></div>
        </section>

        <section className="story-row reverse">
          <div className="story-copy"><span className="story-number">02</span><h3>Know what is really shaping your month</h3><p>Identify the categories and habits behind your spending. Your biggest patterns become visible before they become surprises.</p></div>
          <div className="story-visual story-categories">
            <div className="category-orbit"><span className="category-center">₹31.6k<small>spent</small></span><i className="category-bubble b1">Food</i><i className="category-bubble b2">Home</i><i className="category-bubble b3">Travel</i><i className="category-bubble b4">Bills</i><i className="category-bubble b5">Goals</i></div>
          </div>
        </section>

        <section className="story-row">
          <div className="story-visual story-activity-grid"><div className="grid-title"><strong>Activity</strong><span>689 entries in the last 6 months</span></div><div className="activity-grid">{Array.from({ length: 84 }, (_, index) => <i key={index} className={index % 7 === 0 || index % 11 === 0 ? "active" : ""} />)}</div><div className="grid-legend"><span>Less</span><i /><i className="active" /><i className="strong" /><span>More</span></div></div>
          <div className="story-copy"><span className="story-number">03</span><h3>Notice patterns while they are still useful</h3><p>Watch your spending rhythm across weeks and months. Small changes in the grid add up to better decisions in the real world.</p></div>
        </section>

        <section className="performance-section">
          <div className="story-eyebrow">Your financial performance</div>
          <h2>See how your money<br />performs for you</h2>
          <p>Get a clear breakdown of balance, savings rate, and cash flow without wrestling with spreadsheets.</p>
          <div className="performance-panel">
            <div className="performance-header"><strong><img className="mini-logo" src={logo} alt="" /> Okane</strong><span className="period-pill">September 2026⌄</span></div>
            <div className="performance-metrics"><div><span>Savings rate</span><strong>54.8%</strong><em>Healthy</em></div><div><span>Net savings</span><strong>₹38,400</strong><em>+12.4%</em></div><div><span>Monthly runway</span><strong>4.6 mo</strong><em>Stable</em></div></div>
            <div className="performance-chart"><span className="chart-axis top">₹70k</span><span className="chart-axis mid">₹35k</span><span className="chart-axis bottom">₹0</span><div className="performance-line" /></div>
            <div className="performance-tabs"><span>Income</span><span className="selected">Savings</span><span>Expenses</span><span>Apr</span><span>May</span><span>Jun</span><span>Jul</span><span>Aug</span></div>
          </div>
          <p className="performance-note">Your numbers should tell you something. Okane makes the important parts easy to see, so your next decision starts with context.</p>
        </section>

        <section className="story-row reverse compact-row">
          <div className="story-visual story-score"><div className="score-card"><span>Financial health</span><strong>82</strong><small>Strong foundation</small><div className="score-bar"><i /></div><em>Up 6 points this month</em></div></div>
          <div className="story-copy"><span className="story-number">04</span><h3>Keep a healthy relationship with your money</h3><p>Track progress with a score that reflects your savings, consistency, and budget habits over time.</p></div>
        </section>

        <section className="story-row compact-row">
          <div className="story-copy"><span className="story-number">05</span><h3>Find the places where you can grow</h3><p>Surface your strongest saving categories and the commitments that deserve a closer look.</p></div>
          <div className="story-visual story-ranking"><strong>Working well</strong><span><b>Emergency fund</b><em>92</em></span><span><b>Food budget</b><em>86</em></span><span><b>Subscriptions</b><em>78</em></span></div>
        </section>

        <section className="story-row reverse compact-row">
          <div className="story-visual story-ranking needs-attention"><strong>Needs attention</strong><span><b>Impulse shopping</b><em>2.4x</em></span><span><b>Transport</b><em>1.8x</em></span><span><b>Unused plans</b><em>1.3x</em></span></div>
          <div className="story-copy"><span className="story-number">06</span><h3>Take action where it matters</h3><p>Set a budget, pause a subscription, or move money toward a goal while the insight is still fresh.</p></div>
        </section>

        <section className="story-finale">
          <div className="story-eyebrow">One calm place for all of it</div>
          <h2>Feel your financial life<br />come together.</h2>
          <p>From your first transaction to your biggest goal, Okane keeps the full picture close.</p>
          <div className="finale-orbit"><span className="finale-core">₹</span><i>Income</i><i>Goals</i><i>Budgets</i><i>Habits</i><i>Future</i></div>
          <Link to="/signup" className="finale-cta">Start your clearer story <ArrowRight size={16} /></Link>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-footer-content">
          <div className="landing-footer-brand">
            <p>Built over hundreds of thoughtful decisions, Okane gives you friendly, privacy-first clarity about your money.</p>
            <span className="footer-status"><i /> Operational</span>
            <span className="footer-year">© 2026 Okane</span>
          </div>
          <div className="landing-footer-links">
            <div><strong>Product</strong><Link to="/">Home</Link><Link to="/signin">Login</Link><Link to="/signup">Register</Link><Link to="/features">Features</Link></div>
            <div><strong>Company</strong><Link to="/about">About</Link><Link to="/how-it-works">How it works</Link><Link to="/about">Privacy</Link><Link to="/about">Terms</Link></div>
            <div><strong>Compare</strong><Link to="/features">Okane vs spreadsheets</Link><Link to="/features">Why Okane</Link></div>
          </div>
        </div>
        <div className="footer-arc-art" aria-hidden="true"><span /><span /><span /></div>
      </footer>

      {/* ================= 60-SECOND VIDEO TOUR MODAL ================= */}
      {tourOpen && (
        <div className="tour-modal-overlay" onClick={() => setTourOpen(false)}>
          <div className="tour-modal-container demo-film-modal" onClick={(e) => e.stopPropagation()}>
            <div className="tour-modal-header">
              <div className="tour-header-title">
                <Sparkles size={18} color="#786a56" />
                <span>Okane Demo</span>
              </div>
              <button className="tour-close-btn" onClick={() => setTourOpen(false)} aria-label="Close demo">
                <X size={20} />
              </button>
            </div>
            <iframe
              className="demo-film-frame"
              src="/Okane-Demo-Film.html"
              title="Okane interactive demo"
              allow="autoplay; fullscreen"
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default LandingPage;

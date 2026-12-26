import React, { useState, useEffect } from "react";
import {
  Receipt,
  Target,
  PieChart,
  TrendingUp,
  Sparkles,
  CheckCircle,
  CreditCard,
  Wallet,
  Award,
  ChevronRight,
  ShieldCheck,
  BarChart2
} from "lucide-react";
import "./AuthVisualCarousel.css";

const CAROUSEL_SLIDES = [
  {
    id: 1,
    tag: "EXPENSE LEDGER",
    title: "Track Your Spending",
    subtitle: "Log every transaction in real-time with category tags & payment methods.",
    icon: Receipt,
    badgeColor: "gold",
    content: (
      <div className="carousel-slide-content">
        <div className="slide-mini-top">
          <div className="slide-metric">
            <span>Net Balance</span>
            <strong>₹1,42,800</strong>
          </div>
          <div className="slide-metric">
            <span>Savings Rate</span>
            <strong className="text-green">54.8%</strong>
          </div>
        </div>

        <div className="slide-tx-list">
          <div className="slide-tx-item">
            <div className="tx-info">
              <span className="tx-icon-box">🛒</span>
              <div>
                <strong>Supermarket Provisions</strong>
                <span className="tx-tag upi">UPI Tag</span>
              </div>
            </div>
            <span className="tx-amount exp">-₹2,450</span>
          </div>

          <div className="slide-tx-item">
            <div className="tx-info">
              <span className="tx-icon-box">💼</span>
              <div>
                <strong>Tech Corp Salary</strong>
                <span className="tx-tag bank">Bank Deposit</span>
              </div>
            </div>
            <span className="tx-amount inc">+₹70,000</span>
          </div>
        </div>
      </div>
    )
  },
  {
    id: 2,
    tag: "SPEND GUARDRAILS",
    title: "Build Better Budgets",
    subtitle: "Set spending caps with automatic color-coded warning thresholds.",
    icon: Target,
    badgeColor: "green",
    content: (
      <div className="carousel-slide-content">
        <div className="slide-b-list">
          <div className="slide-b-item green">
            <div className="b-head">
              <span>🍔 Food & Dining</span>
              <strong>₹12,450 / ₹18,000</strong>
            </div>
            <div className="b-track">
              <div className="b-fill" style={{ width: "69%" }}></div>
            </div>
            <span className="b-status green-text">✓ Green Safe (&lt; 80% cap)</span>
          </div>

          <div className="slide-b-item yellow">
            <div className="b-head">
              <span>🚗 Transport & Fuel</span>
              <strong>₹4,200 / ₹5,000</strong>
            </div>
            <div className="b-track">
              <div className="b-fill" style={{ width: "84%" }}></div>
            </div>
            <span className="b-status yellow-text">⚠️ Yellow Warning (80-100%)</span>
          </div>
        </div>
      </div>
    )
  },
  {
    id: 3,
    tag: "FINANCIAL INTELLIGENCE",
    title: "Understand Your Money",
    subtitle: "Gain total clarity through category analytics & automated AI insights.",
    icon: PieChart,
    badgeColor: "amber",
    content: (
      <div className="carousel-slide-content">
        <div className="slide-ai-alert">
          <Sparkles size={16} />
          <span><strong>AI Insight:</strong> Spending on dining dropped 12% vs July. Savings rate is at an optimal 54.8%.</span>
        </div>

        <div className="slide-cat-pills">
          <div className="cat-pill-row">
            <span>🍽️ Food & Dining</span>
            <strong>₹14,250 (39%)</strong>
          </div>
          <div className="cat-pill-row">
            <span>🏠 Rent & Bills</span>
            <strong>₹12,500 (34%)</strong>
          </div>
        </div>
      </div>
    )
  },
  {
    id: 4,
    tag: "SAVINGS & MILESTONES",
    title: "Reach Your Financial Goals",
    subtitle: "Turn plans into progress with milestone tracking & target dates.",
    icon: Award,
    badgeColor: "purple",
    content: (
      <div className="carousel-slide-content">
        <div className="slide-goal-box">
          <div className="goal-top">
            <div className="goal-title">
              <Award size={18} />
              <strong>Emergency Savings Fund</strong>
            </div>
            <span className="goal-pct">30% Complete</span>
          </div>
          <div className="goal-amt">
            <span>₹1,50,000</span> saved of <span>₹5,00,000</span>
          </div>
          <div className="goal-track">
            <div className="goal-fill" style={{ width: "30%" }}></div>
          </div>
          <div className="goal-milestones">
            <span className="done">Start</span>
            <span className="done">25%</span>
            <span>50%</span>
            <span>Goal</span>
          </div>
        </div>
      </div>
    )
  }
];

function AuthVisualCarousel({ initialSlide = 0, autoRotateInterval = 3500 }) {
  const [currentIndex, setCurrentIndex] = useState(initialSlide);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;

    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % CAROUSEL_SLIDES.length);
    }, autoRotateInterval);

    return () => clearInterval(timer);
  }, [isPaused, autoRotateInterval]);

  const activeSlide = CAROUSEL_SLIDES[currentIndex];
  const IconComponent = activeSlide.icon;

  return (
    <div
      className="auth-carousel-container"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      aria-label="Interactive financial feature visual carousel"
    >
      {/* Top Bar Indicator */}
      <div className="carousel-top-bar">
        <div className="carousel-badge">
          <IconComponent size={14} />
          <span>SLIDE 0{activeSlide.id} • {activeSlide.tag}</span>
        </div>
        <span className="live-pulse">
          <span className="pulse-dot"></span> Auto-Syncing
        </span>
      </div>

      {/* Main Animated Slide Body */}
      <div className="carousel-body" key={activeSlide.id}>
        <div className="slide-text">
          <h3>{activeSlide.title}</h3>
          <p>{activeSlide.subtitle}</p>
        </div>

        {/* Visual Component Render */}
        <div className="slide-visual-wrapper">
          {activeSlide.content}
        </div>
      </div>

      {/* Bottom Pagination Dots */}
      <div className="carousel-footer">
        <div className="carousel-dots">
          {CAROUSEL_SLIDES.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              className={`dot-btn ${idx === currentIndex ? "active" : ""}`}
              onClick={() => setCurrentIndex(idx)}
              aria-label={`Go to slide ${idx + 1}`}
            />
          ))}
        </div>
        <span className="pause-hint">{isPaused ? "Paused on hover" : "Auto-rotating"}</span>
      </div>
    </div>
  );
}

export default AuthVisualCarousel;

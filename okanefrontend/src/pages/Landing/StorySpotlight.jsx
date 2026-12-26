import { ArrowDownRight, ArrowUpRight, Check, ShieldCheck } from "lucide-react";
import logo from "../../assets/logo.png";
import "./StorySpotlight.css";

const previewStates = {
  overview: {
    label: "September overview",
    total: "₹1,42,800",
    change: "+12.4% this month",
    stats: [["Income", "₹70,000"], ["Expenses", "₹31,600"], ["Savings rate", "54.8%"]],
    chartLabel: "Balance trend",
    bars: [34, 48, 42, 61, 53, 76, 67, 88],
    rows: [["Monthly salary", "Today", "+₹70,000", "income"], ["Home & rent", "Yesterday", "−₹22,000", "expense"], ["Dining", "Yesterday", "−₹1,280", "expense"]],
  },
  rhythm: {
    label: "Monthly rhythm",
    total: "₹38,400",
    change: "Saved this month",
    stats: [["Income added", "₹70,000"], ["Budget used", "42%"], ["Next review", "Day 30"]],
    chartLabel: "Progress through the month",
    bars: [28, 38, 46, 49, 63, 70, 82, 91],
    rows: [["Salary received", "Day 01", "Added", "income"], ["Budget check", "Day 05", "On track", "steady"], ["Monthly review", "Day 30", "Upcoming", "steady"]],
  },
  privacy: {
    label: "Your private workspace",
    total: "Your full picture",
    change: "Private by design",
    stats: [["Clear by default", "Always"], ["Your decisions", "Yours"], ["Useful context", "In view"]],
    chartLabel: "A calmer financial picture",
    bars: [38, 53, 47, 64, 58, 77, 70, 89],
    rows: [["Income and bills", "Connected", "In view", "income"], ["Everyday choices", "Organized", "In context", "steady"], ["Your next goal", "Progress", "Visible", "steady"]],
  },
};

function StorySpotlight({ variant, eyebrow, title, body, screenLabel }) {
  const preview = previewStates[variant];

  return (
    <section className={`story-spotlight page-shell story-spotlight--${variant}`}>
      <div className="story-spotlight-copy">
        <span className="story-kicker">{eyebrow}</span>
        <h2>{title}</h2>
        <p>{body}</p>
        <span className="spotlight-assurance"><Check size={15} /> {screenLabel}</span>
      </div>
      <div className="spotlight-frame" role="img" aria-label={`${screenLabel}: Okane financial dashboard preview`}>
        <div className="spotlight-windowbar">
          <img className="spotlight-brand-mark" src={logo} alt="" />
          <strong>Okane</strong>
          <span className="spotlight-window-label">{preview.label}</span>
          <span className="spotlight-window-dots"><i /><i /><i /></span>
        </div>
        <div className="spotlight-screen-content">
          <div className="spotlight-balance">
            <span>{variant === "rhythm" ? "Net savings" : variant === "privacy" ? "A clearer view" : "Total balance"}</span>
            <strong>{preview.total}</strong>
            <small>{variant === "privacy" ? <ShieldCheck size={12} /> : <ArrowUpRight size={12} />} {preview.change}</small>
          </div>
          <div className="spotlight-stats">
            {preview.stats.map(([label, value]) => (
              <div key={label}><span>{label}</span><strong>{value}</strong></div>
            ))}
          </div>
          <div className="spotlight-lower-grid">
            <div className="spotlight-chart-card">
              <div className="spotlight-card-heading"><strong>{preview.chartLabel}</strong><span>6 months</span></div>
              <div className="spotlight-chart">
                {preview.bars.map((height, index) => <i key={index} style={{ "--bar-height": `${height}%` }} />)}
              </div>
              <div className="spotlight-chart-labels"><span>Apr</span><span>May</span><span>Jun</span><span>Jul</span><span>Aug</span><span>Sep</span></div>
            </div>
            <div className="spotlight-activity-card">
              <div className="spotlight-card-heading"><strong>{variant === "rhythm" ? "Recent steps" : "Recent activity"}</strong><span>•••</span></div>
              {preview.rows.map(([label, date, value, type]) => (
                <div className="spotlight-row" key={label}>
                  <i className={`spotlight-row-mark ${type}`} />
                  <span><strong>{label}</strong><small>{date}</small></span>
                  <b className={type === "income" ? "positive" : ""}>{value}</b>
                </div>
              ))}
              {variant === "privacy" && <div className="spotlight-private-note"><ShieldCheck size={12} /> Your information stays yours</div>}
              {variant === "rhythm" && <div className="spotlight-private-note"><ArrowDownRight size={12} /> Small steps, clear progress</div>}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default StorySpotlight;
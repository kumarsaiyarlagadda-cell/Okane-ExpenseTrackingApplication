import { ArrowRight, BarChart3, CircleDollarSign, Target } from "lucide-react";
import { Link } from "react-router-dom";
import logo from "../../assets/logo.png";
import "./HowItWorks.css";
import "./LandingMotion.css";
import "./PublicStoryTheme.css";
import StorySpotlight from "./StorySpotlight";

const steps = [
  { number: "01", icon: CircleDollarSign, title: "Bring your money into view", text: "Add income, expenses, and recurring bills in seconds. Give each entry a category and payment method so the context stays useful. You do not need a perfect system to begin; you only need a first honest picture." },
  { number: "02", icon: Target, title: "Set a few guardrails", text: "Choose the budgets and goals that fit your life today. Okane shows your progress before a small drift becomes a surprise, without treating every month like a test you can fail." },
  { number: "03", icon: BarChart3, title: "Let the patterns speak", text: "Your dashboard connects the dots across weeks and months, so you can make your next decision from a clear, living picture instead of a guess." }
];

function HowItWorks() {
  return (
    <div className="how-story-page">
      <main>
        <section className="how-hero page-shell">
          <Link to="/" className="story-back-link"><img src={logo} alt="" /> Back to Okane</Link>
          <div className="how-hero-copy">
            <span className="story-kicker">A simple rhythm</span>
            <h1>Good money habits should feel <em>lighter.</em></h1>
            <p>Okane meets you where your money already is, then gives every decision a little more context. The workflow is simple enough for a busy Tuesday and useful enough for a whole year.</p>
            <Link to="/signup" className="story-cta">Try the rhythm <ArrowRight size={17} /></Link>
          </div>
          <figure className="story-image-frame rhythm-visual">
            <img src="/images/how-payday-progress-art.png" alt="A monthly flow connecting payday, bills, savings, allowance, and progress" />
          </figure>
        </section>

        <section className="how-steps page-shell">
          <div className="section-intro">
            <span className="story-kicker">Three moves, one clearer life</span>
            <h2>Start small. See more.</h2>
            <p>There is no complicated setup ritual. Okane becomes more useful as you use it, building a clear record from the ordinary decisions you already make.</p>
          </div>
          <div className="step-list">
            {steps.map(({ number, icon: Icon, title, text }, index) => (
              <article className={`how-step step-${index + 1}`} key={number}>
                <div className="step-marker"><Icon size={20} /><span>{number}</span></div>
                <div><h3>{title}</h3><p>{text}</p></div>
                <ArrowRight className="step-arrow" size={20} />
              </article>
            ))}
          </div>
        </section>

        <section className="month-story page-shell">
          <div className="month-copy">
            <span className="story-kicker">A month in Okane</span>
            <h2>One calm loop, from payday to progress.</h2>
            <p>By the end of a month, the small actions have become a useful record. You can see what came in, what went out, and what deserves your attention next.</p>
          </div>
          <figure className="story-image-frame month-visual">
            <img src="/images/how-financial-health-art.png" alt="A financial health score with progress indicators, daily habits, and a savings trend" />
          </figure>
        </section>

        <section className="how-proof-band">
          <div className="page-shell proof-grid">
            <div>
              <span className="story-kicker">The daily view</span>
              <h2>A little attention goes a long way.</h2>
              <p>Open Okane for a few minutes and leave knowing what changed, what is steady, and where your next move can help. The point is not to watch your money all day. It is to make the important moments easier to notice.</p>
            </div>
            <figure className="story-image-frame monthly-rhythm-visual">
              <img src="/images/how-monthly-rhythm-art.png" alt="A monthly rhythm dashboard showing savings, budgets, progress, and recent steps" />
            </figure>
          </div>
        </section>

        <StorySpotlight variant="rhythm" eyebrow="A month, made legible" title="Small steps build a useful picture." body="Add the everyday details, check your progress at a glance, and let the month take shape over time. The next useful decision becomes easier to spot." screenLabel="A simple rhythm from payday to review" />
      </main>
      <footer className="story-footer">
        <span><img src={logo} alt="" /> Okane</span>
        <span>One clear step at a time.</span>
        <Link to="/features">See all features <ArrowRight size={14} /></Link>
      </footer>
    </div>
  );
}

export default HowItWorks;

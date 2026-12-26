import { ArrowRight, BarChart3, Check, FileDown, Target, Wallet } from "lucide-react";
import { Link } from "react-router-dom";
import logo from "../../assets/logo.png";
import "./Features.css";
import "./LandingMotion.css";
import "./PublicStoryTheme.css";
import StorySpotlight from "./StorySpotlight";

const featureGroups = [
  { icon: Wallet, number: "01", title: "See the whole picture", text: "A calm command center for your balance, income, expenses, and savings rate. The numbers that matter most are always within reach." },
  { icon: BarChart3, number: "02", title: "Understand the movement", text: "Follow spending patterns by category and time. Clear visual signals turn a long transaction list into a story you can act on." },
  { icon: Target, number: "03", title: "Give every goal a direction", text: "Set practical budgets, watch progress in real time, and make room for the things you are building toward." },
  { icon: FileDown, number: "04", title: "Keep your record", text: "Export clean reports whenever you need them. Your financial history remains useful beyond the screen." }
];

function Features() {
  return (
    <div className="feature-story-page">
      <main>
        <section className="feature-story-hero page-shell">
          <Link to="/" className="story-back-link"><img src={logo} alt="" /> Back to Okane</Link>
          <div className="story-hero-grid">
            <div className="story-hero-copy">
              <span className="story-kicker">The Okane toolkit</span>
              <h1>Everything you need to feel <em>clear</em> about money.</h1>
              <p>Okane brings the moving parts of your financial life into one calm, considered space. No spreadsheet gymnastics. No noise. Just a beautiful view of what is happening and what comes next.</p>
              <Link to="/signup" className="story-cta">Start your clearer story <ArrowRight size={17} /></Link>
            </div>
            <figure className="story-image-frame feature-dashboard-visual">
              <img src="/images/feature-balance-overview-art.png" alt="A connected balance dashboard showing accounts and a rising balance trend" />
            </figure>
          </div>
        </section>

        <section className="feature-groups page-shell">
          <div className="section-intro">
            <span className="story-kicker">Built around real life</span>
            <h2>Power without the clutter.</h2>
            <p>Every feature is designed to answer one useful question: what should I know about my money right now? Together, they give everyday choices the context they deserve.</p>
          </div>
          <div className="feature-group-grid">
            {featureGroups.map(({ icon: Icon, number, title, text }) => (
              <article className="feature-group" key={number}>
                <div className="group-icon"><Icon size={20} /></div>
                <span className="group-number">{number}</span>
                <h3>{title}</h3>
                <p>{text}</p>
                <Link to="/signup">Explore the workspace <ArrowRight size={15} /></Link>
              </article>
            ))}
          </div>
        </section>

        <section className="feature-gallery page-shell">
          <div className="gallery-copy">
            <span className="story-kicker">The details, made visible</span>
            <h2>Patterns become helpful when you can actually see them.</h2>
            <p>Okane turns transactions into a living picture of your month. Spot the category growing faster than expected, notice the habit that is working, and decide with the full picture in front of you.</p>
            <Link to="/how-it-works" className="text-link">See how it works <ArrowRight size={15} /></Link>
          </div>
          <div className="gallery-visuals">
            <figure className="story-image-frame">
              <img src="/images/feature-category-activity-art.png" alt="Financial activity across the last 30 days, highlighted by spending patterns" />
            </figure>
          </div>
        </section>

        <section className="feature-detail-band">
          <div className="page-shell detail-grid">
            <div>
              <span className="story-kicker">Made for momentum</span>
              <h2>From first entry to next decision.</h2>
              <p>Log a purchase, see its place in the month, and move forward with context. Okane keeps the trail visible without making you stare at it.</p>
              <div className="detail-list">
                <span><Check size={15} /> Real-time balance math</span>
                <span><Check size={15} /> Budgets that warn early</span>
                <span><Check size={15} /> Private by design</span>
              </div>
            </div>
            <figure className="story-image-frame ledger-visual">
              <img src="/images/feature-transactions-art.png" alt="Recent transactions organized with categories, dates, and amounts" />
            </figure>
          </div>
        </section>

        <StorySpotlight variant="overview" eyebrow="A clearer monthly view" title="The important details, all in one place." body="Balances, activity, and progress work together as one calm picture, so you can move from noticing a change to understanding what it means." screenLabel="A connected view of your money" />
      </main>
      <footer className="story-footer">
        <span><img src={logo} alt="" /> Okane</span>
        <span>Money, with more context.</span>
        <Link to="/about">Why Okane <ArrowRight size={14} /></Link>
      </footer>
    </div>
  );
}

export default Features;

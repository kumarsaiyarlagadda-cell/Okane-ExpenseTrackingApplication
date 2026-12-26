import { ArrowRight, Eye, Heart, LockKeyhole, Sparkles, Users } from "lucide-react";
import { Link } from "react-router-dom";
import logo from "../../assets/logo.png";
import "./About.css";
import "./LandingMotion.css";
import "./PublicStoryTheme.css";
import StorySpotlight from "./StorySpotlight";

const principles = [
  { icon: Eye, title: "Clarity over complexity", text: "The right information should feel easy to find and even easier to understand." },
  { icon: LockKeyhole, title: "Privacy is a feature", text: "Your financial life belongs to you. Okane keeps that relationship direct and respectful." },
  { icon: Heart, title: "Progress without pressure", text: "Better money habits are built with useful context, not guilt or impossible rules." }
];

function About() {
  return (
    <div className="about-story-page">
      <main>
        <section className="about-hero page-shell">
          <Link to="/" className="story-back-link"><img src={logo} alt="" /> Back to Okane</Link>
          <div className="about-hero-grid">
            <div>
              <span className="story-kicker">A note from Okane</span>
              <h1>Money is personal. Your tools should be, too.</h1>
              <p>We built Okane for the space between a spreadsheet and a bank statement: the part where real life happens, choices get made, and a little clarity can change the whole month.</p>
              <Link to="/signup" className="story-cta">Make it yours <ArrowRight size={17} /></Link>
            </div>
            <div className="about-signal">
              <figure className="story-image-frame signal-orbit">
                <img src="/images/about-money-orbit-art.png" alt="Spending categories orbiting a central monthly balance" />
              </figure>
              <span className="signal-caption"><Sparkles size={15} /> Thoughtful by design</span>
            </div>
          </div>
        </section>

        <section className="principles page-shell">
          <div className="section-intro">
            <span className="story-kicker">What we believe</span>
            <h2>More than a tracker.</h2>
            <p>Okane is a point of view about how financial software can make room for better decisions. It should feel precise, private, and human at the same time.</p>
          </div>
          <div className="principle-grid">
            {principles.map(({ icon: Icon, title, text }) => (
              <article className="principle" key={title}>
                <div className="principle-icon"><Icon size={20} /></div>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="about-story-band">
          <div className="page-shell about-band-grid">
            <div className="quote-mark">“</div>
            <div>
              <p className="big-quote">When your money makes sense, you get more of your attention back for the life it is meant to support.</p>
              <span className="quote-caption">The reason we keep building Okane</span>
            </div>
          </div>
        </section>

        <section className="origin-section page-shell">
          <div className="origin-copy">
            <span className="story-kicker">Why we started</span>
            <h2>Replacing the blank spreadsheet with a living picture.</h2>
            <p>Spreadsheets are powerful, but they ask you to be the accountant, designer, and analyst all at once. Traditional banking apps show transactions, but rarely show the meaning behind them.</p>
            <p>Okane sits between those two worlds. It gives you structure without rigidity, beautiful visuals without distraction, and insights that are close enough to use in everyday life.</p>
          </div>
          <figure className="story-image-frame comparison-visual">
            <img src="/images/about-financial-picture-art.png" alt="An overview of cash flow, net worth, income, expenses, and savings trends" />
          </figure>
        </section>

        <section className="people-section">
          <div className="page-shell people-grid">
            <div>
              <span className="story-kicker">Made for real lives</span>
              <h2>Wherever you are starting from.</h2>
              <p>Students, professionals, freelancers, families, and anyone trying to make a little more sense of the month. Okane is designed to grow with the way your life actually moves.</p>
            </div>
            <div className="people-card">
              <div><Users size={18} /><strong>For every kind of month</strong></div>
              <span>First salary</span>
              <span>New home</span>
              <span>Freelance season</span>
              <span>Building a future</span>
            </div>
          </div>
        </section>

        <StorySpotlight variant="privacy" eyebrow="The product, by design" title="Clarity should feel calm, private, and human." body="Every view is shaped around useful context, thoughtful hierarchy, and room to make your own decisions. Your financial life stays personal, even as the patterns become easier to see." screenLabel="Designed around your privacy" />
        <section className="about-final page-shell">
          <span className="story-kicker">Come along</span>
          <h2>A calmer relationship<br />with your money starts here.</h2>
          <Link to="/signup" className="story-cta">Start with Okane <ArrowRight size={17} /></Link>
        </section>
      </main>
      <footer className="story-footer">
        <span><img src={logo} alt="" /> Okane</span>
        <span>Built with care for real life.</span>
        <Link to="/how-it-works">How it works <ArrowRight size={14} /></Link>
      </footer>
    </div>
  );
}

export default About;

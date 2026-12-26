import { useState } from "react";
import "./SignIn.css";
import { Link, useNavigate } from "react-router-dom";
import { FcGoogle } from "react-icons/fc";
import logo from "../assets/logo.png";
import loginAvatar from "../assets/login-avatar.png";
import API from "../api";
import { saveAuthSession } from "../auth/authStorage";
import { useGoogleSignIn } from "../auth/useGoogleSignIn";
import { isGoogleConfigured } from "../auth/googleAuth";

function SignIn() {
  const navigate = useNavigate();
  const googleEnabled = isGoogleConfigured();

  const [formData, setFormData] = useState({ email: "", password: "" });
  const [error,   setError]   = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  /* ── Google Sign-In hook ── */
  const { triggerGoogleSignIn } = useGoogleSignIn({
    enableOneTap: true,
    onError: (msg) => {
      setGoogleLoading(false);
      setError(msg);
    },
    onSuccess: ({ token, user, onboardingCompleted }) => {
      setGoogleLoading(false);
      setSuccess("Google sign-in successful! Redirecting...");
      setTimeout(() => {
        navigate(onboardingCompleted === false ? "/onboarding" : "/dashboard");
      }, 800);
    },
  });

  const handleGoogleClick = () => {
    setGoogleLoading(true);
    setError("");
    triggerGoogleSignIn();
  };

  const handleChange = (e) =>
    setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!formData.email || !formData.password) {
      setError("Please fill in all fields");
      return;
    }

    setLoading(true);
    try {
      const response = await API.post("/auth/login", {
        email:    formData.email,
        password: formData.password,
      });

      const { token, user, onboardingCompleted } = response.data;

      saveAuthSession({ token, user, provider: user?.provider || "LOCAL" });

      setSuccess("Login successful! Redirecting...");
      setTimeout(() => {
        navigate(onboardingCompleted === false ? "/onboarding" : "/dashboard");
      }, 800);
    } catch (err) {
      setError(
        err.response?.data?.error ||
        (err.message?.includes("Network") ? "Network error. Please try again." : "Invalid email or password.")
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="signin-page">
      <div className="auth-top-link">
        <img src={loginAvatar} alt="" />
        <Link to="/signup">Create an account</Link>
      </div>

      {/* ── Left branding ── */}
      <div className="signin-left">
        <Link to="/" className="brand">
          <img src={logo} alt="Okane" />
          <h2>Okane</h2>
        </Link>
      </div>

      {/* ── Right form ── */}
      <div className="signin-right">
        <div className="signin-card">
          <h2>Sign In</h2>
          <p>Continue your financial journey.</p>

          {error   && <div className="auth-alert error">{error}</div>}
          {success && <div className="auth-alert success">{success}</div>}

          <form onSubmit={handleSubmit}>
            <div className="input-group">
              <label>Email</label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Enter your email"
                autoComplete="email"
                required
              />
            </div>

            <div className="input-group">
              <label>Password</label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
              />
            </div>

            <div className="extra">
              <label>
                <input type="checkbox" /> Remember me
              </label>
              <Link to="/forgot-password">Forgot Password?</Link>
            </div>

            <button className="signin-btn" type="submit" disabled={loading || googleLoading}>
              {loading ? "Signing In..." : "Sign In"}
            </button>
          </form>

          {googleEnabled && (
            <>
              <div className="divider"><span>OR</span></div>

              <button
                type="button"
                className="google-btn"
                onClick={handleGoogleClick}
                disabled={loading || googleLoading}
              >
                <FcGoogle style={{ fontSize: "20px" }} />
                <span>{googleLoading ? "Connecting with Google..." : "Continue with Google"}</span>
              </button>
            </>
          )}

          <p className="signup-text">
            Don't have an account? <Link to="/signup"> Create Account</Link>
          </p>
        </div>
      </div>

      <footer className="auth-footer">
        <div className="auth-footer-brand"><strong>Build a better relationship with your money.</strong><span>Private by design. Clear by default.</span></div>
        <div><strong>Product</strong><Link to="/features">Features</Link><Link to="/how-it-works">How It Works</Link><Link to="/about">About Us</Link></div>
        <div><strong>Account</strong><Link to="/signup">Create account</Link><Link to="/">Home</Link></div>
      </footer>
    </div>
  );
}

export default SignIn;

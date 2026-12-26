import { useState } from "react";
import "./SignUp.css";
import { Link, useNavigate } from "react-router-dom";
import logo from "../assets/logo.png";
import loginAvatar from "../assets/login-avatar.png";
import { FcGoogle } from "react-icons/fc";
import API from "../api";
import { useGoogleSignIn } from "../auth/useGoogleSignIn";
import { isGoogleConfigured } from "../auth/googleAuth";

function SignUp() {
  const navigate = useNavigate();
  const googleEnabled = isGoogleConfigured();
  
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [error, setError]     = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  /* ── Google Sign-In hook ── */
  const { triggerGoogleSignIn } = useGoogleSignIn({
    enableOneTap: false, // Don't auto-prompt on signup page
    onError: (msg) => {
      setGoogleLoading(false);
      setError(msg);
    },
    onSuccess: ({ token, user, onboardingCompleted }) => {
      setGoogleLoading(false);
      setSuccess("Google sign-up successful! Setting up your experience...");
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

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const validate = () => {
    if (!formData.email || !formData.password || !formData.confirmPassword)
      return "All fields are required";

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email))
      return "Invalid email format";

    if (formData.password.length < 6)
      return "Password must be at least 6 characters";

    if (formData.password !== formData.confirmPassword)
      return "Passwords do not match";

    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const err = validate();
    if (err) { setError(err); return; }

    setLoading(true);
    try {
      const response = await API.post("/auth/signup", {
        email:    formData.email,
        password: formData.password,
        fullName: formData.email.split("@")[0],
        phone:    null,
        currency: "INR",
      });

      // Save token so onboarding API calls work immediately
      if (response.data?.token) {
        localStorage.setItem("token", response.data.token);
      }
      if (response.data?.user) {
        localStorage.setItem("user", JSON.stringify(response.data.user));
      }

      setSuccess("Account created! Setting up your experience...");
      setTimeout(() => navigate("/onboarding"), 1200);
    } catch (err) {
      setError(err.response?.data?.error || "Signup failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="signup-page">
      <div className="auth-top-link">
        <img src={loginAvatar} alt="" />
        <Link to="/signin">Log in</Link>
      </div>

      {/* Left */}
      <div className="signup-left">
        <Link to="/" className="brand">
          <img src={logo} alt="Okane Logo" />
          <h2>Okane</h2>
        </Link>
      </div>

      {/* Right */}
      <div className="signup-right">
        <div className="signup-card">
          <h2>Sign Up</h2>
          <p>Start your financial journey today.</p>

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
                placeholder="Create a password"
                required
              />
            </div>

            <div className="input-group">
              <label>Confirm Password</label>
              <input
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                placeholder="Confirm your password"
                required
              />
            </div>

            <button className="signup-btn" type="submit" disabled={loading || googleLoading}>
              {loading ? "Creating Account..." : "Create Account"}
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
                <FcGoogle className="google-icon" />
                <span>{googleLoading ? "Connecting with Google..." : "Continue with Google"}</span>
              </button>
            </>
          )}

          <p className="signin-text">
            Already have an account?
            <Link to="/signin"> Sign In</Link>
          </p>
        </div>
      </div>

      <footer className="auth-footer">
        <div className="auth-footer-brand"><strong>Build a better relationship with your money.</strong><span>Private by design. Clear by default.</span></div>
        <div><strong>Product</strong><Link to="/features">Features</Link><Link to="/how-it-works">How It Works</Link><Link to="/about">About Us</Link></div>
        <div><strong>Account</strong><Link to="/signin">Log in</Link><Link to="/">Home</Link></div>
      </footer>
    </div>
  );
}

export default SignUp;

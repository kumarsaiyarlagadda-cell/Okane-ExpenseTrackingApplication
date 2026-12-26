import { useState } from "react";
import { Link } from "react-router-dom";
import logo from "../assets/logo.png";
import "./ForgotPassword.css";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  const handleSubmit = (event) => {
    event.preventDefault();
    setMessage("Password reset is not available yet. Please contact support for help.");
  };

  return (
    <main className="forgot-password-page">
      <Link to="/signin" className="forgot-password-brand" aria-label="Okane sign in">
        <img src={logo} alt="" />
        <span>Okane</span>
      </Link>

      <section className="forgot-password-content" aria-labelledby="forgot-password-title">
        <h1 id="forgot-password-title">Forgot Password</h1>
        <p>Enter your account’s email and we’ll send you an email to reset the password.</p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="reset-email">Email address</label>
          <input
            id="reset-email"
            type="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setMessage("");
            }}
            placeholder="name@example.com"
            autoComplete="email"
            required
          />
          <button type="submit">Send email</button>
        </form>

        {message && <p className="forgot-password-message" role="status">{message}</p>}

        <Link to="/signin" className="forgot-password-help">Forgot the email address?</Link>
      </section>
    </main>
  );
}

export default ForgotPassword;
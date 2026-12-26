import React from "react";
import { Link, useLocation } from "react-router-dom";
import logo from "../assets/logo.png";
import "./PublicNavbar.css";

function PublicNavbar() {
  const location = useLocation();
  const { pathname } = location;

  return (
    <header className="public-navbar">
      <div className="nav-container">
        {/* Brand Logo & Name */}
        <Link to="/" className="nav-brand">
          <img src={logo} alt="Okane Logo" className="nav-logo" />
          <span className="nav-brand-title">Okane</span>
        </Link>

        {/* Navigation Links with Active State Line Motion */}
        <nav className="nav-menu">
          <ul className="nav-links">
            <li>
              <Link
                to="/features"
                className={`nav-link-item ${pathname === "/features" ? "active" : ""}`}
              >
                Features
              </Link>
            </li>
            <li>
              <Link
                to="/how-it-works"
                className={`nav-link-item ${pathname === "/how-it-works" ? "active" : ""}`}
              >
                How It Works
              </Link>
            </li>
            <li>
              <Link
                to="/about"
                className={`nav-link-item ${pathname === "/about" ? "active" : ""}`}
              >
                About
              </Link>
            </li>
          </ul>
        </nav>

        {/* Action Buttons styled with Ultra-Premium Luxury Gold Theme */}
        <div className="nav-actions">
          <Link to="/signin" className="nav-btn-signin">
            Sign In
          </Link>
          <Link to="/signup" className="nav-btn-signup">
            Register
          </Link>
        </div>
      </div>
    </header>
  );
}

export default PublicNavbar;

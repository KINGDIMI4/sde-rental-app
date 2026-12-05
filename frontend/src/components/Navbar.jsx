
import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router";
import { Menu, ShoppingCart, X } from "lucide-react";

import Logo from "./logo.jsx";
import { useCart } from "../context/CartContext.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function Navbar() {
  const { cart } = useCart();
  const { user, isAuthenticated, logout } = useAuth();

  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    setOpen(false);
    navigate("/login", { replace: true });
  }

  return (
      <header className="site-header">
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>

        <div className="container navbar">
          <Logo />

          <nav
              className={`nav-links ${open ? "is-open" : ""}`}
              id="main-navigation"
              aria-label="Main navigation"
              onClick={() => setOpen(false)}
          >
            <NavLink to="/" end>
              Home
            </NavLink>

            <NavLink to="/vehicles">
              Vehicles
            </NavLink>

            {isAuthenticated && (
                <NavLink to="/my-bookings">
                  My bookings
                </NavLink>
            )}

            {isAuthenticated && user?.role === "ADMIN" && (
                <>
                  <NavLink to="/admin">
                    Admin Dashboard
                  </NavLink>

                  <NavLink to="/rental-desk">
                    Rental desk
                  </NavLink>
                </>
            )}

            <NavLink to="/about">
              About us
            </NavLink>

            <NavLink to="/contact">
              Contact Us
            </NavLink>
          </nav>

          <div className="nav-actions">
            <NavLink
                to="/cart"
                className="cart-link"
                aria-label={`Cart, ${cart.length} ${
                    cart.length === 1 ? "vehicle" : "vehicles"
                }`}
            >
              <ShoppingCart size={17} aria-hidden="true" />
              <span>Cart</span>
              <span className="cart-count">{cart.length}</span>
            </NavLink>

            {isAuthenticated ? (
                <>
                            <span className="nav-user">
                                Hi, {user?.firstName || "Account"}
                            </span>

                  <button
                      type="button"
                      className="button nav-cta"
                      onClick={handleLogout}
                  >
                    Log Out
                  </button>
                </>
            ) : (
                <>
                  <Link to="/login" className="nav-login">
                    Log In
                  </Link>

                  <Link to="/register" className="button nav-cta">
                    Register
                  </Link>
                </>
            )}

            <button
                className="menu-toggle"
                type="button"
                aria-label={
                  open ? "Close navigation" : "Open navigation"
                }
                aria-controls="main-navigation"
                aria-expanded={open}
                onClick={() => setOpen((previous) => !previous)}
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
  );
}

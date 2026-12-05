import { useEffect, useMemo, useState } from "react";
import { Link, Navigate } from "react-router";
import {
    ArrowLeft,
    RefreshCw,
    Search,
    KeyRound
} from "lucide-react";

import { useAuth } from "../context/AuthContext.jsx";
import "./AdminRentals.css";

const API_URL =
    import.meta.env.VITE_API_URL || "http://localhost:8083";

function getValue(row, key) {
    return row[key] ??
        row[key.toUpperCase()] ??
        row[key.toLowerCase()] ??
        null;
}

function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleString();
}

export default function AdminRentals() {
    const { user, token, loading: authLoading } = useAuth();

    const [rentals, setRentals] = useState([]);
    const [search, setSearch] = useState("");
    const [showHistory, setShowHistory] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    async function loadRentals() {
        setLoading(true);
        setError("");

        try {
            const response = await fetch(
                `${API_URL}/api/admin/rentals`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const result = await response.json().catch(() => []);

            if (!response.ok) {
                throw new Error(
                    result.message ||
                    result.error ||
                    "Could not load rental records."
                );
            }

            setRentals(Array.isArray(result) ? result : []);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        if (token && user?.role === "ADMIN") {
            loadRentals();
        }
    }, [token, user?.role]);

    const activeRentals = useMemo(
        () => rentals.filter((rental) => {
            const status = String(getValue(rental, "status") || "")
                .toUpperCase();

            return status === "ACTIVE";
        }),
        [rentals]
    );

    const completedRentals = useMemo(
        () => rentals.filter((rental) => {
            const status = String(getValue(rental, "status") || "")
                .toUpperCase();

            return status === "COMPLETED";
        }),
        [rentals]
    );

    const visibleRentals = useMemo(() => {
        const source = showHistory ? rentals : activeRentals;
        const term = search.trim().toLowerCase();

        if (!term) return source;

        return source.filter((rental) => {
            const fields = [
                "bookingReference",
                "registration",
                "car",
                "customer",
                "status"
            ];

            return fields.some((field) =>
                String(getValue(rental, field) || "")
                    .toLowerCase()
                    .includes(term)
            );
        });
    }, [rentals, activeRentals, showHistory, search]);

    if (authLoading) {
        return <main className="container section">Checking access...</main>;
    }

    if (!token || !user) {
        return <Navigate to="/login" replace />;
    }

    if (user.role !== "ADMIN") {
        return <Navigate to="/" replace />;
    }

    return (
        <main className="admin-rentals container section">
            <Link to="/admin" className="admin-rentals-back">
                <ArrowLeft size={17} />
                Back to dashboard
            </Link>

            <div className="admin-rentals-heading">
                <div>
                    <p className="admin-eyebrow">RIDEGO MANAGEMENT</p>
                    <h1>Active Rentals</h1>
                    <p>Monitor vehicles currently rented by customers.</p>
                </div>

                <button
                    className="button admin-rentals-refresh"
                    onClick={loadRentals}
                    disabled={loading}
                >
                    <RefreshCw size={17} />
                    {loading ? "Refreshing..." : "Refresh"}
                </button>
            </div>

            {error && (
                <div className="admin-rentals-error" role="alert">
                    {error}
                </div>
            )}

            <section className="admin-rentals-stats">
                <article>
                    <KeyRound size={22} />
                    <p>Active rentals</p>
                    <h2>{loading ? "..." : activeRentals.length}</h2>
                </article>

                <article>
                    <p>Completed rentals</p>
                    <h2>{loading ? "..." : completedRentals.length}</h2>
                </article>

                <article>
                    <p>Total rental records</p>
                    <h2>{loading ? "..." : rentals.length}</h2>
                </article>
            </section>

            <section className="admin-rentals-panel">
                <div className="admin-rentals-toolbar">
                    <div className="admin-rentals-search">
                        <Search size={18} />
                        <input
                            type="search"
                            placeholder="Search customer, vehicle or booking..."
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                        />
                    </div>

                    <button
                        type="button"
                        className="admin-rentals-toggle"
                        onClick={() => setShowHistory((current) => !current)}
                    >
                        {showHistory
                            ? "Show active rentals"
                            : "Show all rental history"}
                    </button>
                </div>

                <div className="admin-rentals-table-wrap">
                    <table className="admin-rentals-table">
                        <thead>
                            <tr>
                                <th>Booking reference</th>
                                <th>Customer</th>
                                <th>Vehicle</th>
                                <th>Registration</th>
                                <th>Status</th>
                                <th>Due date</th>
                                <th>Checkout date</th>
                            </tr>
                        </thead>

                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan="7">Loading rental records...</td>
                                </tr>
                            ) : visibleRentals.length === 0 ? (
                                <tr>
                                    <td colSpan="7">
                                        {search
                                            ? "No matching rental records found."
                                            : showHistory
                                                ? "No rental history found."
                                                : "There are currently no active rentals."}
                                    </td>
                                </tr>
                            ) : (
                                visibleRentals.map((rental) => {
                                    const id = getValue(rental, "id");

                                    const status = String(
                                        getValue(rental, "status") || ""
                                    ).toUpperCase();

                                    return (
                                        <tr key={id}>
                                            <td>
                                                <strong>
                                                    {getValue(rental, "bookingReference") || "—"}
                                                </strong>
                                            </td>
                                            <td>{getValue(rental, "customer") || "—"}</td>
                                            <td>{getValue(rental, "car") || "—"}</td>
                                            <td>{getValue(rental, "registration") || "—"}</td>
                                            <td>
                                                <span className={`admin-rental-status ${status.toLowerCase()}`}>
                                                    {status}
                                                </span>
                                            </td>
                                            <td>{formatDate(getValue(rental, "dueDate"))}</td>
                                            <td>{formatDate(getValue(rental, "checkoutAt"))}</td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </section>
        </main>
    );
}

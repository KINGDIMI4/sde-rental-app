import { useEffect, useMemo, useState } from "react";
import { Link, Navigate } from "react-router";
import { ArrowLeft, CalendarDays, Search, RefreshCw } from "lucide-react";

import { useAuth } from "../context/AuthContext.jsx";
import "./AdminReservations.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8083";

function value(row, key) {
    return row[key] ?? row[key.toUpperCase()] ?? row[key.toLowerCase()];
}

function formatDate(date) {
    if (!date) return "N/A";
    const parsed = new Date(date);
    return Number.isNaN(parsed.getTime())
        ? String(date)
        : parsed.toLocaleDateString();
}

function formatStatus(status) {
    return String(status || "UNKNOWN")
        .replaceAll("_", " ")
        .toLowerCase()
        .replace(/\b\w/g, letter => letter.toUpperCase());
}

export default function AdminReservations() {
    const { user, token, loading: authLoading } = useAuth();

    const [reservations, setReservations] = useState([]);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    async function loadReservations() {
        if (!token) return;

        setLoading(true);
        setError("");

        try {
            const response = await fetch(`${API_URL}/api/admin/reservations`, {
                headers: { Authorization: `Bearer ${token}` }
            });

            const result = await response.json().catch(() => []);

            if (!response.ok) {
                throw new Error(
                    result.message || result.error || "Could not load reservations."
                );
            }

            if (!Array.isArray(result)) {
                throw new Error("Unexpected reservations response.");
            }

            setReservations(result);
        } catch (err) {
            setError(err.message || "Something went wrong.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        if (token && user?.role === "ADMIN") loadReservations();
    }, [token, user?.role]);

    const filteredReservations = useMemo(() => {
        const query = search.trim().toLowerCase();

        return reservations.filter(row => {
            const status = String(value(row, "status") || "").toUpperCase();

            if (statusFilter !== "ALL" && status !== statusFilter) return false;

            if (!query) return true;

            return [
                value(row, "bookingReference"),
                value(row, "customer"),
                value(row, "car"),
                value(row, "registration")
            ].some(item => String(item ?? "").toLowerCase().includes(query));
        });
    }, [reservations, search, statusFilter]);

    if (authLoading) return <main className="container section">Checking access...</main>;
    if (!token || !user) return <Navigate to="/login" replace />;
    if (user.role !== "ADMIN") return <Navigate to="/" replace />;

    return (
        <main className="admin-reservations container section">
            <div className="admin-reservations-heading">
                <div>
                    <p className="admin-eyebrow">RIDEGO MANAGEMENT</p>
                    <h1>Reservations</h1>
                    <p>View and monitor customer bookings.</p>
                </div>

                <Link to="/admin" className="button">
                    <ArrowLeft size={17} /> Back to Dashboard
                </Link>
            </div>

            <section className="reservations-panel">
                <div className="reservations-toolbar">
                    <div>
                        <h2>All Reservations</h2>
                        <p>{loading ? "Loading..." : `${filteredReservations.length} reservation(s) found`}</p>
                    </div>

                    <button className="button" onClick={loadReservations} disabled={loading}>
                        <RefreshCw size={16} />
                        {loading ? "Loading..." : "Refresh"}
                    </button>
                </div>

                <div className="reservations-filters">
                    <div className="reservations-search">
                        <Search size={18} />
                        <input
                            type="search"
                            placeholder="Search reference, customer, vehicle..."
                            value={search}
                            onChange={event => setSearch(event.target.value)}
                        />
                    </div>

                    <select
                        value={statusFilter}
                        onChange={event => setStatusFilter(event.target.value)}
                    >
                        <option value="ALL">All statuses</option>
                        {[...new Set(reservations.map(row =>
                            String(value(row, "status") || "").toUpperCase()
                        ).filter(Boolean))].sort().map(status => (
                            <option key={status} value={status}>{formatStatus(status)}</option>
                        ))}
                    </select>
                </div>

                {error && <div className="admin-error" role="alert">{error}</div>}

                {loading ? (
                    <p className="reservations-message">Loading reservations...</p>
                ) : error ? null : filteredReservations.length === 0 ? (
                    <div className="reservations-empty">
                        <CalendarDays size={36} />
                        <h3>No reservations found</h3>
                        <p>Try changing your search or status filter.</p>
                    </div>
                ) : (
                    <div className="reservations-table-wrapper">
                        <table className="reservations-table">
                            <thead>
                                <tr>
                                    <th>Booking reference</th>
                                    <th>Customer</th>
                                    <th>Vehicle</th>
                                    <th>Registration</th>
                                    <th>Pickup</th>
                                    <th>Return</th>
                                    <th>Total</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredReservations.map((row, index) => {
                                    const id = value(row, "id") ?? index;
                                    const status = String(value(row, "status") || "UNKNOWN").toLowerCase().replaceAll("_", "-");

                                    return (
                                        <tr key={id}>
                                            <td><strong>{value(row, "bookingReference") || "N/A"}</strong></td>
                                            <td>{value(row, "customer") || "N/A"}</td>
                                            <td>{value(row, "car") || "N/A"}</td>
                                            <td>{value(row, "registration") || "N/A"}</td>
                                            <td>{formatDate(value(row, "startDate"))}</td>
                                            <td>{formatDate(value(row, "endDate"))}</td>
                                            <td><strong>{Number(value(row, "totalPrice") || 0).toFixed(2)}</strong></td>
                                            <td>
                                                <span className={`reservation-status status-${status}`}>
                                                    {formatStatus(value(row, "status"))}
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </main>
    );
}

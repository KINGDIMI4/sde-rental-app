import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router";
import {
    Users,
    CarFront,
    CheckCircle,
    CalendarDays,
    KeyRound,
    Mail,
    RefreshCw
} from "lucide-react";

import { useAuth } from "../context/AuthContext.jsx";
import "./AdminDashboard.css";

const API_URL =
    import.meta.env.VITE_API_URL || "http://localhost:8083";

const statistics = [
    {
        key: "customers",
        label: "Total customers",
        icon: Users,
        path: "/admin/customers"
    },
    {
        key: "cars",
        label: "Active vehicles",
        icon: CarFront,
        path: "/admin/vehicles"
    },
    {
        key: "availableCars",
        label: "Available vehicles",
        icon: CheckCircle,
        path: "/admin/available-vehicles"
    },
    {
        key: "reservations",
        label: "Total reservations",
        icon: CalendarDays,
        path: "/admin/reservations"
    },
    {
        key: "activeRentals",
        label: "Active rentals",
        icon: KeyRound,
        path: "/admin/active-rentals"
    },
    {
        key: "openMessages",
        label: "Unresolved messages",
        icon: Mail,
        path: "/admin/messages"
    }
];

export default function AdminDashboard() {
    const { user, token, loading: authLoading } = useAuth();

    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    async function loadDashboard() {
        setLoading(true);
        setError("");

        try {
            const response = await fetch(
                `${API_URL}/api/admin/dashboard`,
                {
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const result = await response.json().catch(() => ({}));

            if (!response.ok) {
                throw new Error(
                    result.message ||
                    result.error ||
                    "Could not load dashboard statistics."
                );
            }

            setData(result);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        if (token && user?.role === "ADMIN") {
            loadDashboard();
        }
    }, [token, user?.role]);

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
        <main className="admin-dashboard container section">
            <div className="admin-heading">
                <div>
                    <p className="admin-eyebrow">RIDEGO MANAGEMENT</p>
                    <h1>Admin Dashboard</h1>
                    <p>Monitor your rental business from one place.</p>
                </div>

                <button
                    className="button admin-refresh"
                    onClick={loadDashboard}
                    disabled={loading}
                >
                    <RefreshCw size={17} />
                    {loading ? "Refreshing..." : "Refresh"}
                </button>
            </div>

            {error && (
                <div className="admin-error" role="alert">
                    {error}
                </div>
            )}

            <section className="admin-statistics">
                {statistics.map((item) => {
                    const Icon = item.icon;

                    const cardContent = (
                        <>
                            <div className="admin-stat-icon">
                                <Icon size={23} />
                            </div>

                            <p>{item.label}</p>

                            <h2>
                                {loading
                                    ? "..."
                                    : data?.[item.key] ?? 0}
                            </h2>
                        </>
                    );

                    return item.path ? (
                        <Link
                            key={item.key}
                            to={item.path}
                            className="admin-stat-card admin-stat-card-link"
                        >
                            {cardContent}
                        </Link>
                    ) : (
                        <article
                            className="admin-stat-card"
                            key={item.key}
                        >
                            {cardContent}
                        </article>
                    );
                })}
            </section>

            <section className="admin-management">
                <h2>Management</h2>
                <p>Choose an area to manage your rental business.</p>

                <div className="admin-management-grid">
                    <Link to="/rental-desk" className="admin-management-card">
                        <KeyRound size={25} />
                        <h3>Rental Desk</h3>
                        <p>Manage vehicle handovers and returns.</p>
                    </Link>

                    <Link to="/vehicles" className="admin-management-card">
                        <CarFront size={25} />
                        <h3>Vehicle Catalogue</h3>
                        <p>View the customer-facing vehicle catalogue.</p>
                    </Link>

                    <Link to="/my-bookings" className="admin-management-card">
                        <CalendarDays size={25} />
                        <h3>Bookings</h3>
                        <p>Open the bookings section.</p>
                    </Link>
                </div>
            </section>
        </main>
    );
}




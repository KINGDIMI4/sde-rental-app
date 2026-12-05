import { useEffect, useMemo, useState } from "react";
import { Link, Navigate } from "react-router";
import {
    ArrowLeft,
    Search,
    Users,
    RefreshCw,
    Mail,
    Phone,
    CalendarDays
} from "lucide-react";

import { useAuth } from "../context/AuthContext.jsx";
import "./AdminCustomers.css";

const API_URL =
    import.meta.env.VITE_API_URL || "http://localhost:8083";

function normalizeCustomer(account) {
    return {
        id: account.id ?? account.ID,
        firstName: account.firstName ?? account.FIRSTNAME,
        lastName: account.lastName ?? account.LASTNAME,
        email: account.email ?? account.EMAIL,
        phone: account.phone ?? account.PHONE,
        role: account.role ?? account.ROLE,
        active: account.active ?? account.ACTIVE,
        createdAt: account.createdAt ?? account.CREATEDAT
    };
}

export default function AdminCustomers() {
    const { user, token, loading: authLoading } = useAuth();

    const [customers, setCustomers] = useState([]);
    const [search, setSearch] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    async function loadCustomers() {
        if (!token) return;

        setLoading(true);
        setError("");

        try {
            const response = await fetch(`${API_URL}/api/admin/users`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const result = await response.json().catch(() => []);

            if (!response.ok) {
                throw new Error(
                    result.message ||
                    result.error ||
                    "Could not load customers."
                );
            }

            if (!Array.isArray(result)) {
                throw new Error("The server returned an unexpected response.");
            }

            const normalizedUsers = result.map(normalizeCustomer);

            setCustomers(
                normalizedUsers.filter(
                    (account) =>
                        String(account.role || "").toUpperCase() === "CUSTOMER"
                )
            );
        } catch (err) {
            setError(err.message || "Something went wrong.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        if (token && user?.role === "ADMIN") {
            loadCustomers();
        }
    }, [token, user?.role]);

    const filteredCustomers = useMemo(() => {
        const query = search.trim().toLowerCase();

        if (!query) return customers;

        return customers.filter((customer) => {
            const fullName =
                `${customer.firstName || ""} ${customer.lastName || ""}`;

            return [
                fullName,
                customer.email,
                customer.phone,
                customer.id
            ].some((value) =>
                String(value ?? "").toLowerCase().includes(query)
            );
        });
    }, [customers, search]);

    function formatDate(value) {
        if (!value) return "Not available";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return "Not available";
        }

        return date.toLocaleDateString();
    }

    function isActive(value) {
        return value === true || value === 1 ||
            String(value).toLowerCase() === "true" ||
            String(value) === "1";
    }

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
        <main className="admin-customers container section">
            <div className="customers-heading">
                <div>
                    <p className="admin-eyebrow">RIDEGO MANAGEMENT</p>
                    <h1>Customers</h1>
                    <p>View and search registered customer accounts.</p>
                </div>

                <Link to="/admin" className="button customers-back">
                    <ArrowLeft size={17} />
                    Back to Dashboard
                </Link>
            </div>

            <section className="customers-summary">
                <div className="customers-summary-icon">
                    <Users size={25} />
                </div>

                <div>
                    <p>Total customers</p>
                    <h2>{loading ? "..." : customers.length}</h2>
                </div>
            </section>

            <section className="customers-list-section">
                <div className="customers-list-heading">
                    <div>
                        <h2>Customer accounts</h2>
                        <p>
                            {loading
                                ? "Loading customer accounts..."
                                : `${filteredCustomers.length} customer(s) found`}
                        </p>
                    </div>

                    <button
                        type="button"
                        className="button customers-refresh"
                        onClick={loadCustomers}
                        disabled={loading}
                    >
                        <RefreshCw size={16} />
                        {loading ? "Loading..." : "Refresh"}
                    </button>
                </div>

                <div className="customers-search">
                    <Search size={19} />
                    <input
                        type="search"
                        placeholder="Search by name, email, phone or ID..."
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                    />
                </div>

                {error && (
                    <div className="admin-error" role="alert">
                        {error}
                    </div>
                )}

                {loading ? (
                    <p className="customers-message">
                        Loading customers...
                    </p>
                ) : error ? null : filteredCustomers.length === 0 ? (
                    <div className="customers-empty">
                        <Users size={35} />
                        <h3>No customers found</h3>
                        <p>
                            {search
                                ? "Try a different search term."
                                : "There are no registered customer accounts yet."}
                        </p>
                    </div>
                ) : (
                    <div className="customers-table-wrapper">
                        <table className="customers-table">
                            <thead>
                                <tr>
                                    <th>Customer</th>
                                    <th>Contact information</th>
                                    <th>Registration date</th>
                                    <th>Account status</th>
                                </tr>
                            </thead>

                            <tbody>
                                {filteredCustomers.map((customer) => (
                                    <tr key={customer.id}>
                                        <td>
                                            <div className="customer-name">
                                                <div className="customer-avatar">
                                                    {(
                                                        customer.firstName?.[0] ||
                                                        "C"
                                                    ).toUpperCase()}
                                                </div>

                                                <div>
                                                    <strong>
                                                        {customer.firstName}{" "}
                                                        {customer.lastName}
                                                    </strong>
                                                    <span>
                                                        Customer ID: {customer.id}
                                                    </span>
                                                </div>
                                            </div>
                                        </td>

                                        <td>
                                            <div className="customer-contact">
                                                <span>
                                                    <Mail size={15} />
                                                    {customer.email || "No email"}
                                                </span>
                                                <span>
                                                    <Phone size={15} />
                                                    {customer.phone || "No phone"}
                                                </span>
                                            </div>
                                        </td>

                                        <td>
                                            <span className="customer-date">
                                                <CalendarDays size={15} />
                                                {formatDate(customer.createdAt)}
                                            </span>
                                        </td>

                                        <td>
                                            <span
                                                className={`customer-status ${
                                                    isActive(customer.active)
                                                        ? "is-active"
                                                        : "is-inactive"
                                                }`}
                                            >
                                                {isActive(customer.active)
                                                    ? "Active"
                                                    : "Inactive"}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </main>
    );
}

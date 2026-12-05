import { useEffect, useMemo, useState } from "react";
import { Link, Navigate } from "react-router";
import {
    ArrowLeft, CarFront, Search, RefreshCw,
    Gauge, Fuel, Users, CalendarDays
} from "lucide-react";

import { useAuth } from "../context/AuthContext.jsx";
import "./AdminVehicles.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8083";

export default function AdminVehicles({ availableOnly = false }) {
    const { user, token, loading: authLoading } = useAuth();

    const [cars, setCars] = useState([]);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [activityFilter, setActivityFilter] = useState("ALL");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    async function loadCars() {
        if (!token) return;
        setLoading(true);
        setError("");

        try {
            const response = await fetch(`${API_URL}/api/admin/cars`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const result = await response.json().catch(() => []);

            if (!response.ok) {
                throw new Error(result.message || result.error || "Could not load vehicles.");
            }
            if (!Array.isArray(result)) {
                throw new Error("Unexpected server response.");
            }
            setCars(result);
        } catch (err) {
            setError(err.message || "Something went wrong.");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        if (token && user?.role === "ADMIN") loadCars();
    }, [token, user?.role]);

    function isActive(value) {
        return value === true || value === 1 ||
            String(value).toLowerCase() === "true" || String(value) === "1";
    }

    const availableCount = cars.filter(car =>
        String(car.STATUS).toUpperCase() === "AVAILABLE" && isActive(car.ACTIVE)
    ).length;

    const rentedCount = cars.filter(car =>
        String(car.STATUS).toUpperCase() === "RENTED"
    ).length;

    const filteredCars = useMemo(() => {
        const query = search.trim().toLowerCase();

        return cars.filter(car => {
            const status = String(car.STATUS || "").toUpperCase();
            const active = isActive(car.ACTIVE);

            if (availableOnly && (status !== "AVAILABLE" || !active)) return false;
            if (statusFilter !== "ALL" && status !== statusFilter) return false;
            if (activityFilter === "ACTIVE" && !active) return false;
            if (activityFilter === "INACTIVE" && active) return false;

            if (!query) return true;

            return [
                car.ID, car.REGISTRATION, car.SLUG, car.BRAND,
                car.MODEL, car.CATEGORY, car.COLOR
            ].some(value => String(value ?? "").toLowerCase().includes(query));
        });
    }, [cars, search, statusFilter, activityFilter, availableOnly]);

    function formatStatus(status) {
        return String(status || "UNKNOWN")
            .replaceAll("_", " ")
            .toLowerCase()
            .replace(/\b\w/g, letter => letter.toUpperCase());
    }

    if (authLoading) return <main className="container section">Checking access...</main>;
    if (!token || !user) return <Navigate to="/login" replace />;
    if (user.role !== "ADMIN") return <Navigate to="/" replace />;

    return (
        <main className="admin-vehicles container section">
            <div className="admin-vehicles-heading">
                <div>
                    <p className="admin-eyebrow">RIDEGO MANAGEMENT</p>
                    <h1>{availableOnly ? "Available Vehicles" : "Vehicle Inventory"}</h1>
                    <p>{availableOnly ? "Vehicles ready for rental." : "Monitor the complete vehicle fleet."}</p>
                </div>
                <Link to="/admin" className="button admin-vehicles-back">
                    <ArrowLeft size={17} /> Back to Dashboard
                </Link>
            </div>

            <section className="vehicle-inventory-summary">
                <article className="vehicle-summary-card">
                    <div className="vehicle-summary-icon"><CarFront size={23} /></div>
                    <div><p>Total fleet vehicles</p><h2>{loading ? "..." : cars.length}</h2></div>
                </article>
                <article className="vehicle-summary-card">
                    <div className="vehicle-summary-icon available"><CarFront size={23} /></div>
                    <div><p>Available vehicles</p><h2>{loading ? "..." : availableCount}</h2></div>
                </article>
                <article className="vehicle-summary-card">
                    <div className="vehicle-summary-icon rented"><CalendarDays size={23} /></div>
                    <div><p>Rented vehicles</p><h2>{loading ? "..." : rentedCount}</h2></div>
                </article>
            </section>

            <section className="vehicle-inventory-section">
                <div className="vehicle-inventory-heading">
                    <div>
                        <h2>{availableOnly ? "Available fleet" : "All vehicles"}</h2>
                        <p>{loading ? "Loading..." : `${filteredCars.length} vehicle(s) found`}</p>
                    </div>
                    <button className="button vehicle-refresh" onClick={loadCars} disabled={loading}>
                        <RefreshCw size={16} /> {loading ? "Loading..." : "Refresh"}
                    </button>
                </div>

                <div className="vehicle-inventory-controls">
                    <div className="vehicle-search">
                        <Search size={18} />
                        <input
                            type="search"
                            placeholder="Search registration, brand, model or category..."
                            value={search}
                            onChange={event => setSearch(event.target.value)}
                        />
                    </div>

                    {!availableOnly && <>
                        <select value={statusFilter} onChange={event => setStatusFilter(event.target.value)}>
                            <option value="ALL">All rental statuses</option>
                            <option value="AVAILABLE">Available</option>
                            <option value="RENTED">Rented</option>
                            <option value="MAINTENANCE">Maintenance</option>
                            <option value="OUT_OF_SERVICE">Out of service</option>
                        </select>
                        <select value={activityFilter} onChange={event => setActivityFilter(event.target.value)}>
                            <option value="ALL">All activity statuses</option>
                            <option value="ACTIVE">Active</option>
                            <option value="INACTIVE">Inactive</option>
                        </select>
                    </>}
                </div>

                {error && <div className="admin-error" role="alert">{error}</div>}
                {loading ? <p className="vehicle-inventory-message">Loading vehicle inventory...</p>
                    : error ? null
                    : filteredCars.length === 0 ? (
                        <div className="vehicle-inventory-empty">
                            <CarFront size={36} />
                            <h3>No vehicles found</h3>
                            <p>Try changing your search or filters.</p>
                        </div>
                    ) : (
                        <div className="vehicle-table-wrapper">
                            <table className="vehicle-inventory-table">
                                <thead>
                                    <tr>
                                        <th>Vehicle</th><th>Registration</th><th>Category</th>
                                        <th>Daily rate</th><th>Details</th><th>Rental status</th><th>Activity</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredCars.map(car => (
                                        <tr key={car.ID}>
                                            <td><div className="inventory-vehicle-name">
                                                <strong>{car.BRAND} {car.MODEL}</strong>
                                                <span>ID: {car.ID} · {car.PRODUCTIONYEAR || "Year N/A"}</span>
                                            </div></td>
                                            <td><strong>{car.REGISTRATION || "N/A"}</strong></td>
                                            <td>{car.CATEGORY || "Uncategorized"}</td>
                                            <td>
                                                <strong>{Number(car.DAILYRATE || 0).toFixed(2)}</strong>
                                                <span className="inventory-deposit">Deposit: {Number(car.DEPOSIT || 0).toFixed(2)}</span>
                                            </td>
                                            <td><div className="inventory-car-details">
                                                <span><Users size={14} /> {car.SEATS || "?"} seats</span>
                                                <span><Gauge size={14} /> {Number(car.MILEAGE || 0).toLocaleString()} km</span>
                                                <span><Fuel size={14} /> {car.FUEL || "N/A"}</span>
                                            </div></td>
                                            <td><span className={`vehicle-status-badge status-${String(car.STATUS || "").toLowerCase().replaceAll("_", "-")}`}>
                                                {formatStatus(car.STATUS)}
                                            </span></td>
                                            <td><span className={`vehicle-activity-badge ${isActive(car.ACTIVE) ? "activity-active" : "activity-inactive"}`}>
                                                {isActive(car.ACTIVE) ? "Active" : "Inactive"}
                                            </span></td>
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


import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../context/AuthContext.jsx";
import "./MyBookings.css";

const API_URL = (
    import.meta.env.VITE_API_URL || "http://localhost:8083"
).replace(/\/$/, "");

const STATUS = {
    CONFIRMED: "Confirmed",
    IN_PROGRESS: "In progress",
    COMPLETED: "Completed",
    CANCELLED: "Cancelled",
};

// Handle Oracle uppercase fields and camelCase/snake_case fields.
function normalize(row) {
    return Object.fromEntries(
        Object.entries(row).map(([key, value]) => [
            key.replace(/_/g, "").toLowerCase(),
            value,
        ]),
    );
}

function dateLabel(value) {
    if (!value) return "—";

    const date = new Date(
        typeof value === "string" ? value.slice(0, 10) : value,
    );

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
    });
}

function moneyLabel(value, currency) {
    if (
        value == null ||
        value === "" ||
        !Number.isFinite(Number(value))
    ) {
        return "—";
    }

    try {
        return new Intl.NumberFormat("en-GB", {
            style: "currency",
            currency,
        }).format(Number(value));
    } catch {
        return `${Number(value).toFixed(2)} ${currency || ""}`.trim();
    }
}

function BookingList({ token }) {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [expired, setExpired] = useState(false);
    const [filter, setFilter] = useState("ALL");
    const [reload, setReload] = useState(0);

    const [cancellingId, setCancellingId] = useState(null);
    const [cancelMessage, setCancelMessage] = useState("");
    const [cancelError, setCancelError] = useState("");

    useEffect(() => {
        const controller = new AbortController();
        let active = true;

        const timeout = setTimeout(() => controller.abort(), 20000);

        async function fetchBookings() {
            setLoading(true);
            setError("");
            setExpired(false);

            try {
                const response = await fetch(
                    `${API_URL}/api/reservations/mine`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`,
                        },
                        signal: controller.signal,
                    },
                );

                if (response.status === 401) {
                    if (active) setExpired(true);
                    throw new Error(
                        "Your session has expired. Please log in again.",
                    );
                }

                if (!response.ok) {
                    throw new Error(
                        "Could not load your bookings. Please try again.",
                    );
                }

                const data = await response.json();

                if (!Array.isArray(data)) {
                    throw new Error(
                        "The server returned an unexpected response.",
                    );
                }

                if (active) {
                    setBookings(data.map(normalize));
                }
            } catch (problem) {
                if (active) {
                    setError(
                        problem.name === "AbortError"
                            ? "The request took too long. Please try again."
                            : problem instanceof TypeError
                                ? "Cannot connect to the server. Check that the backend is running."
                                : problem.message,
                    );
                }
            } finally {
                clearTimeout(timeout);
                if (active) setLoading(false);
            }
        }

        fetchBookings();

        return () => {
            active = false;
            clearTimeout(timeout);
            controller.abort();
        };
    }, [token, reload]);

    async function cancelBooking(booking) {
        const bookingId = booking.id;

        const confirmed = window.confirm(
            `Are you sure you want to cancel booking ${
                booking.bookingreference || `#${bookingId}`
            }?`,
        );

        if (!confirmed) return;

        setCancellingId(bookingId);
        setCancelMessage("");
        setCancelError("");

        try {
            const response = await fetch(
                `${API_URL}/api/reservations/${bookingId}/cancel`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${token}`,
                    },
                    body: JSON.stringify({
                        reason: "Cancelled by customer",
                    }),
                },
            );

            let data = {};

            try {
                data = await response.json();
            } catch {
                // The response may not contain JSON.
            }

            if (response.status === 401) {
                setExpired(true);
                throw new Error(
                    "Your session has expired. Please log in again.",
                );
            }

            if (!response.ok) {
                throw new Error(
                    data.message ||
                    data.error ||
                    (response.status === 409
                        ? "This booking cannot be cancelled. Only confirmed bookings with a future pickup date can be cancelled."
                        : "Could not cancel this booking. Please try again."),
                );
            }

            setCancelMessage(
                data.message || "Booking cancelled successfully.",
            );

            // Reload the bookings so the updated status appears.
            setReload((value) => value + 1);
        } catch (problem) {
            setCancelError(
                problem instanceof TypeError
                    ? "Cannot connect to the server. Check that the backend is running."
                    : problem.message,
            );
        } finally {
            setCancellingId(null);
        }
    }

    const visible = bookings.filter(
        (booking) =>
            filter === "ALL" ||
            String(booking.status).toUpperCase() === filter,
    );

    return (
        <>
            <div className="my-bookings-toolbar">
                <div className="field">
                    <label htmlFor="booking-status">Booking status</label>

                    <select
                        id="booking-status"
                        value={filter}
                        onChange={(event) => setFilter(event.target.value)}
                    >
                        <option value="ALL">All bookings</option>

                        {Object.entries(STATUS).map(([value, label]) => (
                            <option key={value} value={value}>
                                {label}
                            </option>
                        ))}
                    </select>
                </div>

                <button
                    type="button"
                    className="button"
                    disabled={loading}
                    onClick={() => setReload((value) => value + 1)}
                >
                    {loading ? "Loading…" : "Refresh"}
                </button>
            </div>

            {cancelMessage && (
                <p className="my-bookings-message" role="status">
                    {cancelMessage}
                </p>
            )}

            {cancelError && (
                <p className="my-bookings-message" role="alert">
                    {cancelError}
                </p>
            )}

            {loading ? (
                <p className="my-bookings-message" role="status">
                    Loading your bookings…
                </p>
            ) : error ? (
                <div className="my-bookings-message">
                    <p role="alert">{error}</p>

                    {expired ? (
                        <Link className="button" to="/login">
                            Log in
                        </Link>
                    ) : (
                        <button
                            type="button"
                            className="button"
                            onClick={() => setReload((value) => value + 1)}
                        >
                            Try again
                        </button>
                    )}
                </div>
            ) : bookings.length === 0 ? (
                <div className="my-bookings-message">
                    <h2>No bookings yet</h2>
                    <p>
                        Your reservations will appear here after you complete
                        checkout.
                    </p>
                    <Link className="button" to="/vehicles">
                        Browse vehicles
                    </Link>
                </div>
            ) : visible.length === 0 ? (
                <p className="my-bookings-message" role="status">
                    No bookings match this status.
                </p>
            ) : (
                <div className="my-bookings-list">
                    {visible.map((booking) => {
                        const status = String(
                            booking.status || "UNKNOWN",
                        ).toUpperCase();

                        const canCancel = status === "CONFIRMED";

                        return (
                            <article
                                className="my-bookings-card"
                                key={booking.id}
                            >
                                <div className="my-bookings-card-heading">
                                    <div>
                                        <h2>{booking.carname || "Vehicle"}</h2>
                                        <p className="my-bookings-reference">
                                            Reference:{" "}
                                            {booking.bookingreference || "—"}
                                        </p>
                                    </div>

                                    <span
                                        className={`my-bookings-status ${
                                            STATUS[status]
                                                ? status.toLowerCase()
                                                : "unknown"
                                        }`}
                                    >
                                        {STATUS[status] || "Unknown status"}
                                    </span>
                                </div>

                                <dl className="my-bookings-details">
                                    <div>
                                        <dt>Pickup date</dt>
                                        <dd>{dateLabel(booking.startdate)}</dd>
                                    </div>

                                    <div>
                                        <dt>Return date</dt>
                                        <dd>{dateLabel(booking.enddate)}</dd>
                                    </div>

                                    <div>
                                        <dt>Duration</dt>
                                        <dd>
                                            {booking.numberofdays == null
                                                ? "—"
                                                : `${booking.numberofdays} day${
                                                    Number(booking.numberofdays) === 1
                                                        ? ""
                                                        : "s"
                                                }`}
                                        </dd>
                                    </div>

                                    <div>
                                        <dt>Pickup location</dt>
                                        <dd>
                                            {booking.pickuplocation || "—"}
                                        </dd>
                                    </div>
                                </dl>

                                <div className="my-bookings-total">
                                    <span>Booking total</span>
                                    <strong>
                                        {moneyLabel(
                                            booking.totalprice,
                                            booking.currency,
                                        )}
                                    </strong>
                                </div>

                                {canCancel && (
                                    <div className="my-bookings-actions">
                                        <button
                                            type="button"
                                            className="button"
                                            disabled={
                                                cancellingId === booking.id
                                            }
                                            onClick={() =>
                                                cancelBooking(booking)
                                            }
                                        >
                                            {cancellingId === booking.id
                                                ? "Cancelling…"
                                                : "Cancel Booking"}
                                        </button>
                                    </div>
                                )}
                            </article>
                        );
                    })}
                </div>
            )}
        </>
    );
}

export default function MyBookings() {
    const { token, loading, isAuthenticated } = useAuth();

    return (
        <main id="main-content" className="my-bookings-page">
            <div className="container section">
                <h1>My bookings</h1>
                <p>Your upcoming rentals and booking history.</p>

                {loading ? (
                    <p role="status">Checking your account…</p>
                ) : isAuthenticated ? (
                    <BookingList key={token} token={token} />
                ) : (
                    <div className="my-bookings-message">
                        <h2>Log in to see your bookings</h2>
                        <p>
                            Your bookings are saved under the account you used
                            at checkout.
                        </p>
                        <Link className="button" to="/login">
                            Log in
                        </Link>
                    </div>
                )}
            </div>
        </main>
    );
}

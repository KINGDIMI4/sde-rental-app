import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../context/AuthContext.jsx";
import { useVehicles } from "../context/VehicleProvider.jsx";
import "./MyBookings.css";
import "./RentalDesk.css";

const API = (
    import.meta.env.VITE_API_URL || "http://localhost:8083"
).replace(/\/$/, "");

const normalize = (row) =>
    Object.fromEntries(
        Object.entries(row).map(([key, value]) => [
            key.replace(/_/g, "").toLowerCase(),
            value,
        ]),
    );

const date = (value) => value ? String(value).slice(0, 10) : "—";

const time = (value) =>
    value ? new Date(value).toLocaleString("en-GB") : "—";

async function request(path, token, options = {}) {
    const response = await fetch(`${API}/api/admin${path}`, {
        ...options,
        signal: options.signal || AbortSignal.timeout(20000),
        headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
        },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            response.status === 401
                ? "Your session expired. Log in again."
                : data.message || "The request could not be completed.",
        );
    }

    return data;
}

function Desk({ token }) {
    const { refreshVehicles } = useVehicles();

    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [filter, setFilter] = useState("ALL");
    const [reload, setReload] = useState(0);
    const [selected, setSelected] = useState(null);
    const [saving, setSaving] = useState(false);

    const busy = useRef(false);

    useEffect(() => {
        let active = true;
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 20000);

        Promise.all([
            request("/reservations", token, {
                signal: controller.signal,
            }),
            request("/rentals", token, {
                signal: controller.signal,
            }),
        ])
            .then(([bookings, rentals]) => {
                if (!Array.isArray(bookings) || !Array.isArray(rentals)) {
                    throw new Error("Unexpected server response.");
                }

                if (active) {
                    setRows([
                        ...rentals.map(normalize).map((row) => ({
                            ...row,
                            kind: "rental",
                        })),
                        ...bookings
                            .map(normalize)
                            .filter((row) => row.status === "CONFIRMED")
                            .map((row) => ({
                                ...row,
                                kind: "booking",
                            })),
                    ]);
                }
            })
            .catch((problem) => {
                if (active) {
                    setError(
                        problem.name === "AbortError"
                            ? "Loading timed out. Check the backend, then refresh."
                            : problem.message,
                    );
                }
            })
            .finally(() => {
                clearTimeout(timeout);
                if (active) setLoading(false);
            });

        return () => {
            active = false;
            clearTimeout(timeout);
            controller.abort();
        };
    }, [token, reload]);

    function reloadRentals() {
        setLoading(true);
        setError("");
        setSelected(null);
        setReload((value) => value + 1);
    }

    async function submit(event) {
        event.preventDefault();

        if (busy.current) return;

        const fields = new FormData(event.currentTarget);
        const returning = selected.kind === "rental";

        const minimum = Math.max(
            Number(selected.mileage || 0),
            Number(selected.checkoutmileage || 0),
        );

        const mileage = Number(fields.get("mileage"));
        const fuelLevel = Number(fields.get("fuelLevel"));

        if (
            !Number.isSafeInteger(mileage) ||
            mileage < minimum ||
            mileage > 9999999999 ||
            !Number.isFinite(fuelLevel) ||
            fuelLevel < 0 ||
            fuelLevel > 100
        ) {
            setMessage("Enter valid mileage and fuel readings.");
            return;
        }

        busy.current = true;
        setSaving(true);
        setMessage("");

        try {
            const result = await request(
                `/rentals/${selected.id}/${returning ? "return" : "checkout"}`,
                token,
                {
                    method: "POST",
                    body: JSON.stringify({
                        mileage,
                        fuelLevel,
                        notes: fields.get("notes"),
                    }),
                },
            );

            setMessage(
                returning
                    ? `Return saved. Vehicle status: ${result.vehicleStatus.replace(/_/g, " ")}.`
                    : "Handover saved. The car is now out with the customer.",
            );

            refreshVehicles();
        } catch (problem) {
            setMessage(
                problem.name === "TimeoutError" || problem instanceof TypeError
                    ? "The response was interrupted. Refresh and check the rental before trying again."
                    : problem.message,
            );
        } finally {
            reloadRentals();
            busy.current = false;
            setSaving(false);
        }
    }

    const visible = rows.filter(
        (row) => filter === "ALL" || row.status === filter,
    );

    return (
        <>
            <div className="my-bookings-toolbar">
                <div className="field">
                    <label htmlFor="rental-filter">Show rentals</label>

                    <select
                        id="rental-filter"
                        value={filter}
                        disabled={saving}
                        onChange={(event) => setFilter(event.target.value)}
                    >
                        <option value="ALL">All</option>
                        <option value="CONFIRMED">Awaiting pickup</option>
                        <option value="ACTIVE">Out with customer</option>
                        <option value="COMPLETED">Returned</option>
                    </select>
                </div>

                <button
                    className="button"
                    disabled={loading || saving}
                    onClick={reloadRentals}
                >
                    Refresh
                </button>
            </div>

            {message && (
                <p className="my-bookings-message" role="status">
                    {message}
                </p>
            )}

            {loading ? (
                <p role="status">Loading rentals…</p>
            ) : error ? (
                <p role="alert">{error}</p>
            ) : visible.length === 0 ? (
                <p>No rentals match this filter.</p>
            ) : (
                <div className="my-bookings-list">
                    {visible.map((row) => {
                        const returning = row.kind === "rental";
                        const completed = row.status === "COMPLETED";

                        const minimum = Math.max(
                            Number(row.mileage || 0),
                            Number(row.checkoutmileage || 0),
                        );

                        const editing =
                            selected?.id === row.id &&
                            selected?.kind === row.kind;

                        return (
                            <article
                                className="my-bookings-card"
                                key={`${row.kind}-${row.id}`}
                            >
                                <div className="my-bookings-card-heading">
                                    <div>
                                        <h2>{row.car}</h2>
                                        <p>
                                            {row.registration} · {row.customer}
                                        </p>
                                    </div>

                                    <strong>
                                        {completed
                                            ? "Returned"
                                            : returning
                                                ? "Out with customer"
                                                : "Awaiting pickup"}
                                    </strong>
                                </div>

                                <p className="my-bookings-reference">
                                    Reference: {row.bookingreference}
                                </p>

                                <dl className="my-bookings-details">
                                    <div>
                                        <dt>{returning ? "Handed over" : "Pickup date"}</dt>
                                        <dd>
                                            {returning
                                                ? time(row.checkoutat)
                                                : date(row.startdate)}
                                        </dd>
                                    </div>

                                    <div>
                                        <dt>Expected return date</dt>
                                        <dd>
                                            {date(returning ? row.duedate : row.enddate)}
                                        </dd>
                                    </div>

                                    {completed && (
                                        <div>
                                            <dt>Actually returned</dt>
                                            <dd>{time(row.returnedat)}</dd>
                                        </div>
                                    )}
                                </dl>

                                {!completed && !editing && (
                                    <button
                                        className="button"
                                        disabled={saving}
                                        onClick={() => {
                                            setMessage("");
                                            setSelected(row);
                                        }}
                                    >
                                        {returning ? "Record return" : "Record handover"}
                                    </button>
                                )}

                                {editing && (
                                    <form className="rental-desk-form" onSubmit={submit}>
                                        <p>
                                            {returning
                                                ? "Confirm only after the car has physically arrived back."
                                                : "Confirm only when you hand the car and keys to the customer."}
                                        </p>

                                        <div className="field">
                                            <label htmlFor="desk-mileage">
                                                Actual odometer reading (km)
                                            </label>
                                            <input
                                                id="desk-mileage"
                                                name="mileage"
                                                type="number"
                                                min={minimum}
                                                max="9999999999"
                                                step="1"
                                                required
                                                disabled={saving}
                                                placeholder={`At least ${minimum}`}
                                            />
                                        </div>

                                        <div className="field">
                                            <label htmlFor="desk-fuel">
                                                Actual fuel / battery level (%)
                                            </label>
                                            <input
                                                id="desk-fuel"
                                                name="fuelLevel"
                                                type="number"
                                                min="0"
                                                max="100"
                                                step="0.01"
                                                required
                                                disabled={saving}
                                            />
                                        </div>

                                        <div className="field">
                                            <label htmlFor="desk-notes">Notes (optional)</label>
                                            <textarea
                                                id="desk-notes"
                                                name="notes"
                                                maxLength={2000}
                                                disabled={saving}
                                            />
                                        </div>

                                        <div className="rental-desk-actions">
                                            <button
                                                className="button"
                                                type="submit"
                                                disabled={saving}
                                            >
                                                {saving
                                                    ? "Saving…"
                                                    : returning
                                                        ? "Confirm return"
                                                        : "Confirm handover"}
                                            </button>

                                            <button
                                                className="button"
                                                type="button"
                                                disabled={saving}
                                                onClick={() => setSelected(null)}
                                            >
                                                Cancel
                                            </button>
                                        </div>
                                    </form>
                                )}
                            </article>
                        );
                    })}
                </div>
            )}
        </>
    );
}

export default function RentalDesk() {
    const { token, user, loading, isAuthenticated } = useAuth();

    return (
        <main id="main-content" className="my-bookings-page">
            <div className="container section">
                <h1>Rental desk</h1>
                <p>Record vehicle handovers and confirm actual returns.</p>

                {loading ? (
                    <p>Checking your account…</p>
                ) : !isAuthenticated ? (
                    <Link className="button" to="/login">
                        Log in
                    </Link>
                ) : user?.role !== "ADMIN" ? (
                    <p>This page is for administrators.</p>
                ) : (
                    <Desk key={token} token={token} />
                )}
            </div>
        </main>
    );
}
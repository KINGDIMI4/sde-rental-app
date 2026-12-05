import { useState } from "react";
import { Link } from "react-router";
import {
    ArrowLeft,
    ArrowRight,
    ShieldCheck,
    CheckCircle,
} from "lucide-react";

import { useCart } from "../context/CartContext.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useVehicles } from "../context/VehicleProvider.jsx";

import {
    DEPOSIT_PER_VEHICLE,
    displayDate,
    money,
    rentalError,
    rentalQuote,
} from "../utils/rental.js";

const API_URL =
    import.meta.env.VITE_API_URL || "http://localhost:8083";

// Frontend location names mapped to Oracle location IDs.
const LOCATION_IDS = {
    "Debrecen City Centre": 1,
    "Debrecen Airport": 2,
};

// Basic Demo Cover costs €8 per day in the database.
const INSURANCE_ID = 1;

export default function Checkout() {
    const { cart, removeFromCart } = useCart();
    const { token, user } = useAuth();

    const {
        vehicles,
        loadingVehicles,
        vehicleError,
    } = useVehicles();

    const [confirmed, setConfirmed] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [bookingResults, setBookingResults] = useState([]);

    const [payment, setPayment] = useState("Pay at pickup");

    // Match saved cart items with vehicles returned by the backend.
    const items = cart.flatMap((item) => {
        const vehicle = vehicles.find(
            (entry) => entry.id === String(item.vehicleId)
        );

        return vehicle
            ? [
                {
                    ...item,
                    vehicle,
                    quote: rentalQuote(
                        vehicle,
                        item.pickup,
                        item.returnDate,
                        item.insurance
                    ),
                },
            ]
            : [];
    });

    const hire = items.reduce(
        (sum, item) => sum + item.quote.hire,
        0
    );

    const cover = items.reduce(
        (sum, item) => sum + item.quote.cover,
        0
    );

    const total = hire + cover;
    const deposit = items.length * DEPOSIT_PER_VEHICLE;

    const hasInvalidDates = items.some((item) =>
        rentalError(item.pickup, item.returnDate)
    );

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");

        if (loadingVehicles) {
            setError("Please wait while vehicles are loading.");
            return;
        }

        if (vehicleError) {
            setError("Vehicles could not be loaded. Please try again later.");
            return;
        }

        if (!items.length || hasInvalidDates) {
            setError("Please check your rental dates before continuing.");
            return;
        }

        if (!token) {
            setError("Please log in before confirming your booking.");
            return;
        }

        setSubmitting(true);

        const completedBookings = [];

        try {
            // Create one reservation for each vehicle in the cart.
            for (const item of items) {
                // Use the real Oracle car ID returned by the backend.
                const carId = Number(item.vehicle.id);

                const locationId = LOCATION_IDS[item.location];

                if (!Number.isInteger(carId) || carId <= 0) {
                    throw new Error(
                        "Could not find the database ID for " +
                        item.vehicle.name + "."
                    );
                }

                if (!locationId) {
                    throw new Error(
                        "Could not find the database ID for " +
                        item.location + "."
                    );
                }

                const payload = {
                    carId: carId,
                    pickupLocationId: locationId,
                    returnLocationId: locationId,
                    startDate: item.pickup,
                    endDate: item.returnDate,
                    insuranceId: item.insurance ? INSURANCE_ID : null,
                    notes: null,
                };

                const response = await fetch(
                    API_URL + "/api/reservations",
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                            Authorization: "Bearer " + token,
                        },
                        body: JSON.stringify(payload),
                    }
                );

                const data = await response.json().catch(() => ({}));

                if (!response.ok) {
                    throw new Error(
                        data.message ||
                        data.error ||
                        "Booking failed for " + item.vehicle.name + "."
                    );
                }

                completedBookings.push(data);

                // Remove successfully booked vehicles from the cart.
                removeFromCart(item.vehicleId);
            }

            setBookingResults(completedBookings);
            setConfirmed(true);

        } catch (err) {
            if (completedBookings.length > 0) {
                setError(
                    completedBookings.length +
                    " booking(s) were created successfully, but another " +
                    "booking failed. Successfully booked vehicles have " +
                    "been removed from your cart. " +
                    err.message
                );
            } else {
                setError(
                    err.message || "We could not complete your booking."
                );
            }
        } finally {
            setSubmitting(false);
        }
    }

    // Booking confirmation page.
    if (confirmed) {
        const allEmailsSent =
            bookingResults.length > 0 &&
            bookingResults.every(
                (booking) => booking.emailSent === true
            );

        return (
            <main id="main-content">
                <section className="container section checkout-success">
                    <div className="checkout-success-icon">
                        <CheckCircle size={55} />
                    </div>

                    <h1>Booking confirmed!</h1>

                    <p>
                        Thank you, {user?.firstName || "Customer"}.
                        Your reservation has been successfully created.
                    </p>

                    <h2>Booking details</h2>

                    {bookingResults.map((booking, index) => (
                        <p key={booking.id || index}>
                            Booking reference:{" "}
                            <strong>
                                {booking.bookingReference || "Confirmed"}
                            </strong>
                        </p>
                    ))}

                    {allEmailsSent ? (
                        <p>
                            Your booking confirmation email has been sent to{" "}
                            <strong>{user?.email}</strong>.
                            Please also check your spam folder if it does
                            not appear in your inbox.
                        </p>
                    ) : (
                        <p role="status">
                            Your booking was created, but we could not
                            confirm that the email was sent. Please contact
                            us if you do not receive your confirmation.
                        </p>
                    )}

                    <p>
                        Payment has not been processed. You can pay at
                        the pickup location.
                    </p>

                    <Link to="/" className="button">
                        Return to homepage
                        <ArrowRight size={17} />
                    </Link>
                </section>
            </main>
        );
    }

    // Wait until the backend vehicle list has loaded.
    if (loadingVehicles) {
        return (
            <main id="main-content">
                <section className="container section empty-state">
                    <h1>Loading checkout...</h1>
                    <p>Please wait while we retrieve your vehicle details.</p>
                </section>
            </main>
        );
    }

    // Show an API error rather than displaying an incorrectly empty checkout.
    if (vehicleError) {
        return (
            <main id="main-content">
                <section className="container section empty-state">
                    <h1>Could not load your vehicles.</h1>
                    <p>{vehicleError}</p>

                    <Link to="/vehicles" className="button">
                        Browse vehicles
                        <ArrowRight size={17} />
                    </Link>
                </section>
            </main>
        );
    }

    // Empty checkout page.
    if (!items.length) {
        return (
            <main id="main-content">
                <section className="container section empty-state">
                    <h1>Your checkout is empty.</h1>

                    <p>
                        Add a vehicle to your cart before checking out.
                    </p>

                    <Link to="/vehicles" className="button">
                        Browse vehicles
                        <ArrowRight size={17} />
                    </Link>
                </section>
            </main>
        );
    }

    // Normal checkout page.
    return (
        <main id="main-content">
            <section className="page-banner detail-banner">
                <div className="container">
                    <nav className="breadcrumb" aria-label="Breadcrumb">
                        <Link to="/">Home</Link>
                        <span>/</span>
                        <Link to="/cart">Your cart</Link>
                        <span>/</span>
                        <span aria-current="page">Checkout</span>
                    </nav>

                    <h1>Complete your booking.</h1>

                    <p>
                        Review your rental details before confirming
                        your reservation.
                    </p>
                </div>
            </section>

            <section className="container section">
                <div className="checkout-layout">
                    <form
                        className="checkout-form rental-panel"
                        onSubmit={handleSubmit}
                    >
                        <h2>Customer information</h2>

                        <div className="checkout-fields">
                            <div className="field">
                                <label>Full name</label>

                                <input
                                    type="text"
                                    value={
                                        (
                                            (user?.firstName || "") +
                                            " " +
                                            (user?.lastName || "")
                                        ).trim() || "Logged-in customer"
                                    }
                                    readOnly
                                />
                            </div>

                            <div className="field">
                                <label>Email address</label>

                                <input
                                    type="email"
                                    value={user?.email || ""}
                                    readOnly
                                />
                            </div>

                            <div className="field">
                                <label htmlFor="payment-method">
                                    Payment method
                                </label>

                                <select
                                    id="payment-method"
                                    value={payment}
                                    onChange={(event) =>
                                        setPayment(event.target.value)
                                    }
                                >
                                    <option value="Pay at pickup">
                                        Pay at pickup
                                    </option>

                                    <option value="Card (demo only)">
                                        Card (demo only)
                                    </option>
                                </select>
                            </div>
                        </div>

                        <div className="checkout-payment-note">
                            <ShieldCheck size={20} />

                            <p>
                                Your reservation will be saved in our
                                booking system. No online payment is
                                processed at this stage.
                            </p>
                        </div>

                        {hasInvalidDates && (
                            <p className="form-error" role="alert">
                                Some rental dates are no longer valid.
                                Return to your cart and update them.
                            </p>
                        )}

                        {error && (
                            <p className="form-error" role="alert">
                                {error}
                            </p>
                        )}

                        <button
                            type="submit"
                            className="button button--full"
                            disabled={hasInvalidDates || submitting}
                        >
                            {submitting
                                ? "Confirming your booking..."
                                : "Confirm booking"}

                            {!submitting && <ArrowRight size={17} />}
                        </button>

                        <Link to="/cart" className="text-link">
                            <ArrowLeft size={17} />
                            Back to cart
                        </Link>
                    </form>

                    <aside className="rental-panel checkout-summary">
                        <h2>Booking summary</h2>

                        {items.map((item) => (
                            <article
                                className="checkout-vehicle"
                                key={item.vehicleId}
                            >
                                {item.vehicle.image && (
                                    <img
                                        src={item.vehicle.image}
                                        alt={item.vehicle.name}
                                        onError={(event) => {
                                            event.currentTarget.style.display =
                                                "none";
                                        }}
                                    />
                                )}

                                <div>
                                    <h3>{item.vehicle.name}</h3>

                                    <p>
                                        {displayDate(item.pickup)}
                                        {" → "}
                                        {displayDate(item.returnDate)}
                                    </p>

                                    <p>{item.location}</p>

                                    <strong>
                                        {money(item.quote.total)}
                                    </strong>
                                </div>
                            </article>
                        ))}

                        <div className="price-row">
                            <span>Vehicle hire</span>
                            <strong>{money(hire)}</strong>
                        </div>

                        <div className="price-row">
                            <span>Insurance</span>
                            <strong>{money(cover)}</strong>
                        </div>

                        <div className="price-row price-total">
                            <span>Rental total</span>
                            <strong>{money(total)}</strong>
                        </div>

                        <div className="price-row deposit-row">
                            <span>Refundable deposits, separate</span>
                            <strong>{money(deposit)}</strong>
                        </div>

                        <p className="rental-note">
                            Deposits are shown separately and are not
                            included in the rental total.
                        </p>
                    </aside>
                </div>
            </section>
        </main>
    );
}
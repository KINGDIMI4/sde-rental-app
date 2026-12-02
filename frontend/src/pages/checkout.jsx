
import { useState } from "react";
import { Link } from "react-router";

import {
    ArrowLeft,
    ArrowRight,
    ShieldCheck,
    CheckCircle,
} from "lucide-react";

import { vehicles } from "../Data.js";
import { useCart } from "../context/CartContext.js";

import {
    DEPOSIT_PER_VEHICLE,
    displayDate,
    money,
    rentalError,
    rentalQuote,
} from "../utils/rental.js";

export default function Checkout() {
    const { cart, clearCart } = useCart();

    const [confirmed, setConfirmed] = useState(false);

    const [customer, setCustomer] = useState({
        name: "",
        email: "",
        phone: "",
        payment: "Pay at pickup",
    });

    const items = cart.flatMap((item) => {
        const vehicle = vehicles.find(
            (entry) => entry.id === item.vehicleId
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

    const deposit =
        items.length * DEPOSIT_PER_VEHICLE;

    const hasInvalidDates = items.some((item) =>
        rentalError(item.pickup, item.returnDate)
    );

    function handleChange(event) {
        const { name, value } = event.target;

        setCustomer((current) => ({
            ...current,
            [name]: value,
        }));
    }

    function handleSubmit(event) {
        event.preventDefault();

        if (!items.length || hasInvalidDates) {
            return;
        }

        setConfirmed(true);
        clearCart();
    }

    if (confirmed) {
        return (
            <main id="main-content">
                <section className="container section checkout-success">
                    <div className="checkout-success-icon">
                        <CheckCircle size={55} />
                    </div>

                    <h1>Booking confirmed!</h1>

                    <p>
                        Thank you, {customer.name}. Your demo booking
                        has been completed successfully.
                    </p>

                    <p>
                        A real booking confirmation and payment
                        have not been sent or processed.
                    </p>

                    <Link to="/" className="button">
                        Return to homepage
                        <ArrowRight size={17} />
                    </Link>
                </section>
            </main>
        );
    }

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
                        Enter your details and review your rental
                        before confirming.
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
                                <label htmlFor="customer-name">
                                    Full name
                                </label>

                                <input
                                    id="customer-name"
                                    type="text"
                                    name="name"
                                    value={customer.name}
                                    onChange={handleChange}
                                    placeholder="Enter your full name"
                                    required
                                />
                            </div>

                            <div className="field">
                                <label htmlFor="customer-email">
                                    Email address
                                </label>

                                <input
                                    id="customer-email"
                                    type="email"
                                    name="email"
                                    value={customer.email}
                                    onChange={handleChange}
                                    placeholder="Enter your email"
                                    required
                                />
                            </div>

                            <div className="field">
                                <label htmlFor="customer-phone">
                                    Phone number
                                </label>

                                <input
                                    id="customer-phone"
                                    type="tel"
                                    name="phone"
                                    value={customer.phone}
                                    onChange={handleChange}
                                    placeholder="Enter your phone number"
                                    required
                                />
                            </div>

                            <div className="field">
                                <label htmlFor="payment-method">
                                    Payment method
                                </label>

                                <select
                                    id="payment-method"
                                    name="payment"
                                    value={customer.payment}
                                    onChange={handleChange}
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
                                This is a demonstration checkout.
                                No real payment information is collected
                                and no payment is processed.
                            </p>
                        </div>

                        {hasInvalidDates && (
                            <p className="form-error" role="alert">
                                Some rental dates are no longer valid.
                                Return to your cart and update them.
                            </p>
                        )}

                        <button
                            type="submit"
                            className="button button--full"
                            disabled={hasInvalidDates}
                        >
                            Confirm booking
                            <ArrowRight size={17} />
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
                                <img
                                    src={item.vehicle.image}
                                    alt={item.vehicle.name}
                                />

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

import { useState } from "react";
import { Link } from "react-router";

const API_URL =
    import.meta.env.VITE_API_URL || "http://localhost:8083";

export default function ForgotPassword() {
    const [email, setEmail] = useState("");
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    async function handleSubmit(event) {
        event.preventDefault();

        setMessage("");
        setError("");
        setLoading(true);

        try {
            const response = await fetch(
                `${API_URL}/api/auth/forgot-password`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ email }),
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || "Unable to process your request."
                );
            }

            setMessage(
                data.message ||
                "If an account exists with that email, a password reset link will be sent."
            );
        } catch (err) {
            setError(
                err.message || "Something went wrong. Please try again."
            );
        } finally {
            setLoading(false);
        }
    }

    return (
        <main className="auth-page" id="main-content">
            <section className="auth-card">
                <h1>Forgot Password?</h1>

                <p className="auth-description">
                    Enter the email address associated with your RIDEGO
                    account. If an account exists, we will send you a link
                    to reset your password.
                </p>

                {message && (
                    <div className="auth-success" role="status">
                        {message}
                    </div>
                )}

                {error && (
                    <div className="auth-error" role="alert">
                        {error}
                    </div>
                )}

                <form className="auth-form" onSubmit={handleSubmit}>
                    <div>
                        <label htmlFor="email">Email Address</label>

                        <input
                            id="email"
                            type="email"
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            placeholder="Enter your email"
                            autoComplete="email"
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        className="button button-primary auth-submit"
                        disabled={loading}
                    >
                        {loading ? "Sending..." : "Send Reset Link"}
                    </button>
                </form>

                <p className="auth-footer">
                    Remember your password?{" "}
                    <Link to="/login">Back to Login</Link>
                </p>
            </section>
        </main>
    );
}

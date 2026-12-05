import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Navigate } from "react-router";
import {
    ArrowLeft,
    Mail,
    RefreshCw,
    Search,
    MessageSquare,
    CheckCircle,
    Clock,
    AlertCircle,
    Send
} from "lucide-react";

import { useAuth } from "../context/AuthContext.jsx";
import "./AdminMessages.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8083";

function normalizeMessage(row) {
    return {
        id: row.id ?? row.ID,
        fullName: row.fullName ?? row.FULLNAME ?? row.fullname ?? "",
        email: row.email ?? row.EMAIL ?? "",
        subject: row.subject ?? row.SUBJECT ?? "",
        message: row.message ?? row.MESSAGE ?? "",
        status: String(row.status ?? row.STATUS ?? "NEW").toUpperCase(),
        createdAt: row.createdAt ?? row.CREATEDAT ?? row.created_at ?? ""
    };
}

function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return String(value);

    return date.toLocaleString();
}

function statusLabel(status) {
    return status.replaceAll("_", " ");
}

export default function AdminMessages() {
    const { user, token, loading: authLoading } = useAuth();

    const [messages, setMessages] = useState([]);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [loading, setLoading] = useState(true);
    const [updatingId, setUpdatingId] = useState(null);
    const [replyDrafts, setReplyDrafts] = useState({});
    const [sendingReplyId, setSendingReplyId] = useState(null);
    const [replyFeedback, setReplyFeedback] = useState({});
    const [error, setError] = useState("");

    const isAdmin = String(user?.role ?? user?.ROLE ?? "").toUpperCase() === "ADMIN";

    const fetchMessages = useCallback(async () => {
        if (!token) return;

        setLoading(true);
        setError("");

        try {
            const response = await fetch(`${API_URL}/api/admin/messages`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            if (!response.ok) {
                throw new Error("Could not load customer messages.");
            }

            const data = await response.json();
            setMessages(Array.isArray(data) ? data.map(normalizeMessage) : []);
        } catch (err) {
            setError(err.message || "Something went wrong while loading messages.");
        } finally {
            setLoading(false);
        }
    }, [token]);

    useEffect(() => {
        if (isAdmin && token) {
            fetchMessages();
        }
    }, [isAdmin, token, fetchMessages]);

    async function updateStatus(id, status) {
        setUpdatingId(id);
        setError("");

        try {
            const response = await fetch(`${API_URL}/api/admin/messages/${id}`, {
                method: "PATCH",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ status })
            });

            if (!response.ok) {
                throw new Error("Could not update this message.");
            }

            await fetchMessages();
        } catch (err) {
            setError(err.message || "Could not update message status.");
        } finally {
            setUpdatingId(null);
        }
    }

    async function sendReply(item) {
        const replyMessage = (replyDrafts[item.id] || "").trim();

        if (!replyMessage) {
            setReplyFeedback((previous) => ({
                ...previous,
                [item.id]: {
                    type: "error",
                    message: "Please write a reply before sending."
                }
            }));
            return;
        }

        setSendingReplyId(item.id);

        setReplyFeedback((previous) => ({
            ...previous,
            [item.id]: null
        }));

        try {
            const response = await fetch(
                `${API_URL}/api/admin/messages/${item.id}/reply`,
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ replyMessage })
                }
            );

            if (!response.ok) {
                let errorMessage = "Could not send the reply email.";

                try {
                    const data = await response.json();
                    errorMessage = data.message || data.error || errorMessage;
                } catch {
                    // Keep the default error message.
                }

                throw new Error(errorMessage);
            }

            setReplyDrafts((previous) => ({
                ...previous,
                [item.id]: ""
            }));

            setReplyFeedback((previous) => ({
                ...previous,
                [item.id]: {
                    type: "success",
                    message: `Reply email sent successfully to ${item.email}.`
                }
            }));
        } catch (err) {
            setReplyFeedback((previous) => ({
                ...previous,
                [item.id]: {
                    type: "error",
                    message: err.message || "Could not send the reply email."
                }
            }));
        } finally {
            setSendingReplyId(null);
        }
    }

    const filteredMessages = useMemo(() => {
        const term = search.trim().toLowerCase();

        return messages.filter((item) => {
            const matchesSearch = [
                item.fullName,
                item.email,
                item.subject,
                item.message
            ].some((value) => String(value).toLowerCase().includes(term));

            const matchesStatus =
                statusFilter === "ALL" || item.status === statusFilter;

            return matchesSearch && matchesStatus;
        });
    }, [messages, search, statusFilter]);

    const newCount = messages.filter((item) => item.status === "NEW").length;
    const progressCount = messages.filter((item) => item.status === "IN_PROGRESS").length;
    const resolvedCount = messages.filter((item) => item.status === "RESOLVED").length;

    if (authLoading) {
        return <main className="admin-messages-page">Loading...</main>;
    }

    if (!user || !token) {
        return <Navigate to="/login" replace />;
    }

    if (!isAdmin) {
        return <Navigate to="/" replace />;
    }

    return (
        <main className="admin-messages-page">
            <div className="admin-messages-container">
                <Link to="/admin" className="admin-messages-back">
                    <ArrowLeft size={17} />
                    Back to Dashboard
                </Link>

                <div className="admin-messages-heading">
                    <div>
                        <span className="admin-messages-eyebrow">ADMINISTRATION</span>
                        <h1>Customer Messages</h1>
                        <p>Review customer enquiries, reply to customers and manage their resolution status.</p>
                    </div>

                    <button
                        type="button"
                        className="admin-messages-refresh"
                        onClick={fetchMessages}
                        disabled={loading}
                    >
                        <RefreshCw size={17} />
                        Refresh
                    </button>
                </div>

                <section className="admin-messages-stats">
                    <article>
                        <MessageSquare />
                        <div>
                            <strong>{messages.length}</strong>
                            <span>Total messages</span>
                        </div>
                    </article>

                    <article>
                        <AlertCircle />
                        <div>
                            <strong>{newCount}</strong>
                            <span>New</span>
                        </div>
                    </article>

                    <article>
                        <Clock />
                        <div>
                            <strong>{progressCount}</strong>
                            <span>In progress</span>
                        </div>
                    </article>

                    <article>
                        <CheckCircle />
                        <div>
                            <strong>{resolvedCount}</strong>
                            <span>Resolved</span>
                        </div>
                    </article>
                </section>

                <section className="admin-messages-panel">
                    <div className="admin-messages-toolbar">
                        <div className="admin-messages-search">
                            <Search size={18} />
                            <input
                                type="search"
                                placeholder="Search name, email, subject or message..."
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                            />
                        </div>

                        <select
                            value={statusFilter}
                            onChange={(event) => setStatusFilter(event.target.value)}
                        >
                            <option value="ALL">All statuses</option>
                            <option value="NEW">New</option>
                            <option value="IN_PROGRESS">In progress</option>
                            <option value="RESOLVED">Resolved</option>
                        </select>
                    </div>

                    {error && (
                        <div className="admin-messages-error">
                            {error}
                        </div>
                    )}

                    {loading ? (
                        <p className="admin-messages-empty">Loading messages...</p>
                    ) : filteredMessages.length === 0 ? (
                        <div className="admin-messages-empty">
                            <Mail size={34} />
                            <h3>No messages found</h3>
                            <p>Customer enquiries will appear here when submitted.</p>
                        </div>
                    ) : (
                        <div className="admin-message-list">
                            {filteredMessages.map((item) => (
                                <article className="admin-message-card" key={item.id}>
                                    <div className="admin-message-top">
                                        <div>
                                            <h3>{item.subject || "No subject"}</h3>
                                            <span className="admin-message-date">
                                                {formatDate(item.createdAt)}
                                            </span>
                                        </div>

                                        <span className={`admin-message-status status-${item.status.toLowerCase()}`}>
                                            {statusLabel(item.status)}
                                        </span>
                                    </div>

                                    <div className="admin-message-sender">
                                        <strong>{item.fullName || "Unknown customer"}</strong>
                                        <a href={`mailto:${item.email}`}>
                                            {item.email || "No email provided"}
                                        </a>
                                    </div>

                                    <p className="admin-message-body">
                                        {item.message || "No message content."}
                                    </p>

                                    <div className="admin-message-actions">
                                        <label htmlFor={`message-status-${item.id}`}>
                                            Update status
                                        </label>

                                        <select
                                            id={`message-status-${item.id}`}
                                            value={item.status}
                                            disabled={updatingId === item.id}
                                            onChange={(event) => updateStatus(item.id, event.target.value)}
                                        >
                                            <option value="NEW">New</option>
                                            <option value="IN_PROGRESS">In progress</option>
                                            <option value="RESOLVED">Resolved</option>
                                        </select>

                                        {updatingId === item.id && (
                                            <span>Updating...</span>
                                        )}
                                    </div>

                                    <div className="admin-message-reply">
                                        <label htmlFor={`reply-${item.id}`}>
                                            Reply to customer
                                        </label>

                                        <textarea
                                            id={`reply-${item.id}`}
                                            rows="4"
                                            placeholder="Write your response to this customer..."
                                            value={replyDrafts[item.id] || ""}
                                            disabled={sendingReplyId === item.id}
                                            onChange={(event) =>
                                                setReplyDrafts((previous) => ({
                                                    ...previous,
                                                    [item.id]: event.target.value
                                                }))
                                            }
                                        />

                                        <div className="admin-message-reply-actions">
                                            <button
                                                type="button"
                                                onClick={() => sendReply(item)}
                                                disabled={
                                                    sendingReplyId === item.id ||
                                                    !item.email
                                                }
                                            >
                                                <Send size={16} />
                                                {sendingReplyId === item.id
                                                    ? "Sending..."
                                                    : "Send Reply"}
                                            </button>
                                        </div>

                                        {replyFeedback[item.id] && (
                                            <p
                                                className={`admin-message-reply-feedback ${replyFeedback[item.id].type}`}
                                                role="status"
                                            >
                                                {replyFeedback[item.id].message}
                                            </p>
                                        )}
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </main>
    );
}

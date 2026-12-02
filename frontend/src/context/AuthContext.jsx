
import {
    createContext,
    useContext,
    useEffect,
    useState
} from "react";

const AuthContext = createContext(null);

const API_URL =
    import.meta.env.VITE_API_URL || "http://localhost:8083";

const TOKEN_KEY = "ridego_token";

// Convert the backend user response into a consistent format.
function formatUser(data) {
    if (!data) return null;

    const user = data.user || data;

    return {
        id: user.id ?? user.USER_ID ?? user.user_id,
        firstName: user.firstName ?? user.FIRST_NAME ?? user.first_name,
        lastName: user.lastName ?? user.LAST_NAME ?? user.last_name,
        email: user.email ?? user.EMAIL,
        role: user.role ?? user.ROLE
    };
}

// Send requests to the backend.
async function apiRequest(endpoint, options = {}) {
    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options.headers
        }
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            data.message ||
            data.error ||
            "Something went wrong. Please try again."
        );
    }

    return data;
}

export function AuthProvider({ children }) {
    const [token, setToken] = useState(
        () => localStorage.getItem(TOKEN_KEY)
    );

    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    // Check whether the user already has a valid session.
    useEffect(() => {
        async function checkLogin() {
            const savedToken = localStorage.getItem(TOKEN_KEY);

            if (!savedToken) {
                setLoading(false);
                return;
            }

            try {
                const data = await apiRequest("/api/auth/me", {
                    headers: {
                        Authorization: `Bearer ${savedToken}`
                    }
                });

                setToken(savedToken);
                setUser(formatUser(data));
            } catch (error) {
                localStorage.removeItem(TOKEN_KEY);
                setToken(null);
                setUser(null);
            } finally {
                setLoading(false);
            }
        }

        checkLogin();
    }, []);

    // Save the token and user after login or registration.
    function saveAuthentication(data) {
        if (!data.token) {
            throw new Error("The server did not return an authentication token.");
        }

        localStorage.setItem(TOKEN_KEY, data.token);

        setToken(data.token);
        setUser(formatUser(data));

        return data;
    }

    // Login.
    async function login(email, password) {
        const data = await apiRequest("/api/auth/login", {
            method: "POST",
            body: JSON.stringify({
                email,
                password
            })
        });

        return saveAuthentication(data);
    }

    // Register a new account.
    async function register(firstName, lastName, email, password, phone = "") {
        const data = await apiRequest("/api/auth/register", {
            method: "POST",
            body: JSON.stringify({
                firstName,
                lastName,
                email,
                password,
                phone
            })
        });

        return saveAuthentication(data);
    }

    // Logout.
    async function logout() {
        const savedToken = localStorage.getItem(TOKEN_KEY);

        try {
            if (savedToken) {
                await apiRequest("/api/auth/logout", {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${savedToken}`
                    }
                });
            }
        } finally {
            localStorage.removeItem(TOKEN_KEY);
            setToken(null);
            setUser(null);
        }
    }

    return (
        <AuthContext.Provider
            value={{
                user,
                token,
                loading,
                isAuthenticated: Boolean(token && user),
                login,
                register,
                logout
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

// Access authentication from other components.
export function useAuth() {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error(
            "useAuth must be used inside AuthProvider."
        );
    }

    return context;
}

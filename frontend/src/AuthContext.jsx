/**
 * Shared MajiResolve authentication state.
 * State, functions, objects and component composition.
 * React Context shares login state across routes.
 */
// Import React functions used to create and consume shared state.
import {
    createContext,
    useContext,
    useEffect,
    useMemo,
    useState
} from "react";

// Import the shared API helper and CSRF-token setter.
import { apiRequest, setCsrfToken } from "./api.js";

// Create an initially empty authentication context.
const AuthContext = createContext(null);

// Provide a simple hook for reading authentication anywhere below the provider.
export function useAuth() {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error("useAuth must be used inside AuthProvider.");
    }

    return context;
}

// Store and share the authenticated user for the complete application.
export function AuthProvider({ children }) {
    // user is null when the visitor is not authenticated.
    const [user, setUser] = useState(null);

    // loading remains true while React checks the existing PHP session.
    const [loading, setLoading] = useState(true);

    // Run the session check once when the React application starts.
    useEffect(() => {
        async function restoreSession() {
            try {
                const result = await apiRequest("/auth.php?action=current");
                setUser(result.data.user);
                setCsrfToken(result.data.csrf_token);
            } catch (error) {
                setUser(null);
                setCsrfToken("");
            } finally {
                setLoading(false);
            }
        }

        restoreSession();
    }, []);

    // Send login credentials to PHP and store the returned user.
    async function login(credentials) {
        const result = await apiRequest("/auth.php?action=login", {
            method: "POST",
            body: JSON.stringify(credentials)
        });
        setUser(result.data.user);
        setCsrfToken(result.data.csrf_token);
        return result;
    }

    // Register a resident and store the automatically authenticated user.
    async function register(formData) {
        const result = await apiRequest("/auth.php?action=register", {
            method: "POST",
            body: JSON.stringify(formData)
        });
        setUser(result.data.user);
        setCsrfToken(result.data.csrf_token);
        return result;
    }

    // Destroy the PHP session and clear React authentication state.
    async function logout() {
        await apiRequest("/auth.php?action=logout", { method: "POST" });
        setUser(null);
        setCsrfToken("");
    }

    async function refreshUser() {
        const result = await apiRequest("/auth.php?action=current");
        setUser(result.data.user);
        setCsrfToken(result.data.csrf_token);
        return result;
    }

    // Memoise the shared object to avoid unnecessary consumer renders.
    const value = useMemo(() => ({
        user,
        loading,
        login,
        register,
        logout,
        refreshUser
    }), [user, loading]);

    // Make authentication available to every child component.
    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

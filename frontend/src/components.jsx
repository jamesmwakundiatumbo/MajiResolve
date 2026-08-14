/**
 * Reusable MajiResolve interface components.
 * Props, JSX expressions, composition and single responsibility.
 */
// Import navigation and nested-route components.
import { Link, Navigate, Outlet, useNavigate } from "react-router-dom";

// Import shared authentication state.
import { useAuth } from "./AuthContext.jsx";

// Protect a page from unauthenticated or unauthorised visitors.
export function ProtectedRoute({ roles, children }) {
    const { user, loading } = useAuth();

    if (loading) {
        return <p className="container py-5">Checking your session...</p>;
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (roles && user.role !== "superadmin" && !roles.includes(user.role)) {
        return <Navigate to="/dashboard" replace />;
    }

    return children;
}

// Display a coloured Bootstrap badge for an incident status.
export function StatusBadge({ status }) {
    const classes = {
        Submitted: "text-bg-secondary",
        "Under Review": "text-bg-info",
        Assigned: "text-bg-primary",
        "In Progress": "text-bg-warning",
        Resolved: "text-bg-success",
        Closed: "text-bg-dark",
        Rejected: "text-bg-danger",
        Cancelled: "text-bg-secondary",
        Pending: "text-bg-info",
        Approved: "text-bg-success"
    };

    return (
        <span className={`badge ${classes[status] || "text-bg-secondary"}`}>
            {status}
        </span>
    );
}

// Provide the navigation bar and page container shared by all routes.
export function Layout() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    async function handleLogout() {
        await logout();
        navigate("/login");
    }

    return (
        <>
            <nav className="navbar navbar-expand-lg bg-primary navbar-dark">
                <div className="container">
                    <Link className="navbar-brand fw-bold" to="/">
                        MajiResolve
                    </Link>

                    <button
                        className="navbar-toggler"
                        type="button"
                        data-bs-toggle="collapse"
                        data-bs-target="#mainNavigation"
                        aria-controls="mainNavigation"
                        aria-expanded="false"
                        aria-label="Toggle navigation"
                    >
                        <span className="navbar-toggler-icon" />
                    </button>

                    <div className="collapse navbar-collapse" id="mainNavigation">
                        <div className="navbar-nav ms-auto align-items-lg-center gap-lg-2">
                            {user ? (
                                <>
                                    <Link className="nav-link" to="/dashboard">
                                        Dashboard
                                    </Link>
                                    {(user.role === "resident" || user.role === "superadmin") && (
                                        <Link className="nav-link" to="/incidents/new">
                                            Report Incident
                                        </Link>
                                    )}
                                    {user.role === "superadmin" && (
                                        <>
                                            <Link className="nav-link" to="/applications">
                                                Applications
                                            </Link>
                                            <Link className="nav-link" to="/reports">
                                                Reports
                                            </Link>
                                        </>
                                    )}
                                    <span className="navbar-text small">
                                        {user.full_name} ({user.role === "superadmin"
                                            ? "MoWS Nairobi County Superadmin"
                                            : user.role})
                                    </span>
                                    <button
                                        className="btn btn-outline-light btn-sm"
                                        onClick={handleLogout}
                                        type="button"
                                    >
                                        Logout
                                    </button>
                                </>
                            ) : (
                                <>
                                    <Link className="nav-link" to="/login">Login</Link>
                                    <Link className="nav-link" to="/register">Register</Link>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </nav>

            <main>
                <Outlet />
            </main>

            <footer className="border-top mt-5 py-4 text-center text-secondary">
                MajiResolve. SDG 6 community water incident management.
            </footer>
        </>
    );
}

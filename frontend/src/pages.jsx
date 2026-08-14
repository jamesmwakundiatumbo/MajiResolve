/**
 * MajiResolve application pages.
 * CLASS CONCEPTS: function components, state, events, arrays, loops through map(),
 * conditional rendering, JSX, props, let/const and arrow functions.
 */
// Import React state and lifecycle hooks.
import { useEffect, useState } from "react";

// Import React Router helpers.
import { Link, useNavigate, useParams } from "react-router-dom";

// Import shared authentication, API and status UI.
import { useAuth } from "./AuthContext.jsx";
import { apiRequest } from "./api.js";
import { StatusBadge } from "./components.jsx";

// Display the public MajiResolve introduction.
// CLASS CONCEPTS: function component, JSX, composition, Bootstrap classes and props.
export function HomePage() {
    return (
        <>
            <section className="hero-section py-5">
                <div className="container py-lg-4">
                    <div className="row align-items-center g-5">
                        <div className="col-lg-7">
                            <span className="badge rounded-pill text-bg-success mb-3">
                                United Nations SDG 6
                            </span>

                            <p className="text-uppercase fw-semibold text-primary mb-2">
                                Clean Water and Sanitation
                            </p>

                            <h1 className="display-3 fw-bold mb-3">
                                MajiResolve
                            </h1>

                            <p className="lead text-secondary">
                                One React-based web application for reporting, assigning,
                                tracking and resolving community water-service incidents.
                            </p>

                            <div className="d-flex flex-wrap gap-2 mt-4">
                                <Link className="btn btn-primary btn-lg" to="/register">
                                    Create resident account
                                </Link>

                                <Link className="btn btn-outline-primary btn-lg" to="/login">
                                    Login to MajiResolve
                                </Link>
                            </div>
                        </div>

                        <div className="col-lg-5">
                            <div className="card border-0 shadow-lg hero-card">
                                <div className="card-body p-4 p-lg-5">
                                    <h2 className="h4 mb-4">How MajiResolve works</h2>

                                    <ol className="workflow-list mb-0">
                                        <li>A resident reports a water incident.</li>
                                        <li>An officer reviews and assigns it.</li>
                                        <li>A technician records repair progress.</li>
                                        <li>The incident is resolved and closed.</li>
                                        <li>The resident can confirm it is sorted and leave feedback.</li>
                                        <li>The complete history remains available.</li>
                                    </ol>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <section className="container py-5" aria-labelledby="features-title">
                <div className="text-center mb-4">
                    <h2 id="features-title" className="h1">
                        One application, three connected roles
                    </h2>
                    <p className="text-secondary">
                        Each component supports one part of the same incident-resolution workflow.
                    </p>
                </div>

                <div className="row g-4">
                    <RoleCard
                        title="Resident"
                        description="Registers, reports incidents, tracks status, confirms when an issue is sorted and leaves feedback."
                        icon="1"
                    />

                    <RoleCard
                        title="Officer"
                        description="Reviews reports, assigns technicians, rejects invalid reports and closes resolved incidents."
                        icon="2"
                    />

                    <RoleCard
                        title="Technician"
                        description="Views assigned incidents, starts work and records resolution."
                        icon="3"
                    />
                </div>
            </section>

            <section className="container pb-5" aria-labelledby="report-title">
                <div className="text-center mb-4">
                    <h2 id="report-title" className="h3">
                        How a resident reports an issue
                    </h2>
                </div>
                <div className="row g-4">
                    <div className="col-md-4">
                        <p className="mb-1 fw-semibold">1. Sign up</p>
                        <p className="text-secondary mb-0">Create a resident account, then log in.</p>
                    </div>
                    <div className="col-md-4">
                        <p className="mb-1 fw-semibold">2. Report</p>
                        <p className="text-secondary mb-0">Describe the water problem, area and landmark.</p>
                    </div>
                    <div className="col-md-4">
                        <p className="mb-1 fw-semibold">3. Confirm Sorted</p>
                        <p className="text-secondary mb-0">When it is fixed, confirm Sorted and add a short comment.</p>
                    </div>
                </div>
            </section>

            <section className="bg-white border-top border-bottom py-5">
                <div className="container">
                    <div className="row g-4 align-items-center">
                        <div className="col-lg-7">
                            <h2 className="h2">Problem addressed</h2>
                            <p className="mb-0 text-secondary">
                                Informal reports made through telephone calls, verbal messages
                                or unstructured chats can be lost, duplicated or difficult to
                                follow. MajiResolve gives every incident a tracking number,
                                responsible role, current status and permanent history.
                            </p>
                        </div>

                        <div className="col-lg-5">
                            <div className="p-4 rounded-4 bg-primary-subtle">
                                <strong>Honest project contribution:</strong>
                                <p className="mb-0 mt-2">
                                    MajiResolve does not physically repair water infrastructure.
                                    It improves reporting, coordination, transparency and accountability.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </>
    );
}

// Reusable role card.
// CLASS CONCEPTS: props, component composition and single responsibility.
function RoleCard({ title, description, icon }) {
    return (
        <div className="col-md-4">
            <article className="card border-0 shadow-sm h-100 role-card">
                <div className="card-body p-4">
                    <div className="role-number mb-3" aria-hidden="true">
                        {icon}
                    </div>
                    <h3 className="h4">{title}</h3>
                    <p className="text-secondary mb-0">{description}</p>
                </div>
            </article>
        </div>
    );
}


// Authenticate an existing user.
export function LoginPage() {
    const { user, login } = useAuth();
    const navigate = useNavigate();
    const [form, setForm] = useState({ email: "", password: "" });
    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);

    function handleChange(event) {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");
        setSubmitting(true);

        try {
            await login(form);
            navigate("/dashboard");
        } catch (requestError) {
            setError(requestError.message);
        } finally {
            setSubmitting(false);
        }
    }

    if (user) {
        return <Navigate to="/dashboard" replace />;
    }

    return (
        <AuthCard title="Login">
            {error && <div className="alert alert-danger">{error}</div>}
            <form onSubmit={handleSubmit}>
                <TextField label="Email address" name="email" type="email" value={form.email} onChange={handleChange} />
                <TextField label="Password" name="password" type="password" value={form.password} onChange={handleChange} />
                <button className="btn btn-primary w-100" disabled={submitting}>
                    {submitting ? "Logging in..." : "Login"}
                </button>
            </form>
            <div className="mt-3 d-flex justify-content-between">
                <Link to="/register">Register</Link>
                <Link to="/forgot-password">Forgot password?</Link>
            </div>
        </AuthCard>
    );
}

// Register a new resident user.
export function RegisterPage() {
    const { user, register } = useAuth();
    const navigate = useNavigate();
    const [form, setForm] = useState({
        full_name: "",
        email: "",
        phone: "",
        password: "",
        password_confirmation: ""
    });
    const [errors, setErrors] = useState({});
    const [message, setMessage] = useState("");
    const [submitting, setSubmitting] = useState(false);

    function handleChange(event) {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setErrors({});
        setMessage("");
        setSubmitting(true);

        try {
            await register(form);
            navigate("/incidents/new");
        } catch (requestError) {
            setMessage(requestError.message);
            setErrors(requestError.errors || {});
        } finally {
            setSubmitting(false);
        }
    }

    if (user) {
        return <Navigate to="/incidents/new" replace />;
    }

    return (
        <AuthCard title="Create resident account">
            {message && <div className="alert alert-danger">{message}</div>}
            <form onSubmit={handleSubmit} noValidate>
                <TextField label="Full name" name="full_name" value={form.full_name} onChange={handleChange} error={errors.full_name} />
                <TextField label="Email address" name="email" type="email" value={form.email} onChange={handleChange} error={errors.email} />
                <TextField label="Telephone number" name="phone" value={form.phone} onChange={handleChange} error={errors.phone} />
                <TextField label="Password" name="password" type="password" value={form.password} onChange={handleChange} error={errors.password} />
                <TextField label="Confirm password" name="password_confirmation" type="password" value={form.password_confirmation} onChange={handleChange} error={errors.password_confirmation} />
                <button className="btn btn-primary w-100" disabled={submitting}>
                    {submitting ? "Registering..." : "Register and report an issue"}
                </button>
                <p className="small text-secondary mt-3 mb-0">
                    After you register you will go straight to the report form.
                </p>
            </form>
        </AuthCard>
    );
}

// Request a password-reset token.
export function ForgotPasswordPage() {
    const [email, setEmail] = useState("");
    const [message, setMessage] = useState("");
    const [token, setToken] = useState("");

    async function handleSubmit(event) {
        event.preventDefault();
        setMessage("");
        setToken("");

        try {
            const result = await apiRequest("/auth.php?action=forgot", {
                method: "POST",
                body: JSON.stringify({ email })
            });
            setMessage(result.message);
            setToken(result.data.development_token || "");
        } catch (requestError) {
            setMessage(requestError.message);
        }
    }

    return (
        <AuthCard title="Forgot password">
            {message && <div className="alert alert-info">{message}</div>}
            {token && (
                <div className="alert alert-warning small">
                    <strong>Local demonstration token:</strong>
                    <div className="text-break font-monospace">{token}</div>
                    <Link to={`/reset-password?token=${token}`}>Open reset form</Link>
                </div>
            )}
            <form onSubmit={handleSubmit}>
                <TextField label="Registered email" name="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
                <button className="btn btn-primary w-100">Create reset instruction</button>
            </form>
        </AuthCard>
    );
}

// Reset a password using the token copied from the forgot-password page.
export function ResetPasswordPage() {
    const query = new URLSearchParams(window.location.hash.split("?")[1] || "");
    const [form, setForm] = useState({
        token: query.get("token") || "",
        password: "",
        password_confirmation: ""
    });
    const [message, setMessage] = useState("");
    const [success, setSuccess] = useState(false);

    function handleChange(event) {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    }

    async function handleSubmit(event) {
        event.preventDefault();

        try {
            const result = await apiRequest("/auth.php?action=reset", {
                method: "POST",
                body: JSON.stringify(form)
            });
            setMessage(result.message);
            setSuccess(true);
        } catch (requestError) {
            setMessage(requestError.message);
            setSuccess(false);
        }
    }

    return (
        <AuthCard title="Reset password">
            {message && (
                <div className={`alert ${success ? "alert-success" : "alert-danger"}`}>
                    {message}
                </div>
            )}
            <form onSubmit={handleSubmit}>
                <TextField label="Reset token" name="token" value={form.token} onChange={handleChange} />
                <TextField label="New password" name="password" type="password" value={form.password} onChange={handleChange} />
                <TextField label="Confirm new password" name="password_confirmation" type="password" value={form.password_confirmation} onChange={handleChange} />
                <button className="btn btn-primary w-100">Reset password</button>
            </form>
        </AuthCard>
    );
}

// Show role-appropriate counts, filters and incident records.
export function DashboardPage() {
    const { user, refreshUser } = useAuth();
    const [summary, setSummary] = useState({ total: 0, open_count: 0, resolved_count: 0, closed_count: 0 });
    const [incidents, setIncidents] = useState([]);
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("");
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function loadDashboard() {
            setLoading(true);
            setMessage("");

            try {
                const query = new URLSearchParams({ search, status });
                const [summaryResult, incidentResult] = await Promise.all([
                    apiRequest("/dashboard.php"),
                    apiRequest(`/incidents.php?${query.toString()}`)
                ]);
                setSummary(summaryResult.data.summary);
                setIncidents(incidentResult.data.incidents);
            } catch (requestError) {
                setMessage(requestError.message);
            } finally {
                setLoading(false);
            }
        }

        loadDashboard();
    }, [search, status]);

    const title = {
        resident: "My reported incidents",
        officer: "All community incidents",
        technician: "My assigned incidents",
        superadmin: "Nairobi County ministry oversight"
    }[user.role];

    return (
        <div className="container py-4">
            <div className="d-flex flex-wrap justify-content-between gap-3 align-items-center mb-4">
                <div>
                    <h1 className="h2 mb-1">{title}</h1>
                    <p className="text-secondary mb-0">
                        Role: {user.role === "superadmin"
                            ? "Ministry Superadmin · Nairobi County"
                            : user.role}
                    </p>
                </div>
                {(user.role === "resident" || user.role === "superadmin") && (
                    <Link className="btn btn-primary" to="/incidents/new">
                        Report incident
                    </Link>
                )}
            </div>

            <div className="row g-3 mb-4">
                <SummaryCard label="Total" value={summary.total} />
                <SummaryCard label="Open" value={summary.open_count} />
                <SummaryCard label="Resolved" value={summary.resolved_count} />
                <SummaryCard label="Closed" value={summary.closed_count} />
            </div>

            <div className="card border-0 shadow-sm mb-4">
                <div className="card-body">
                    <div className="row g-3">
                        <div className="col-md-8">
                            <label className="form-label" htmlFor="search">Search</label>
                            <input
                                id="search"
                                className="form-control"
                                placeholder="Tracking number or title"
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                            />
                        </div>
                        <div className="col-md-4">
                            <label className="form-label" htmlFor="status">Status</label>
                            <select
                                id="status"
                                className="form-select"
                                value={status}
                                onChange={(event) => setStatus(event.target.value)}
                            >
                                <option value="">All statuses</option>
                                {["Submitted", "Under Review", "Assigned", "In Progress", "Resolved", "Closed", "Rejected", "Cancelled"].map((item) => (
                                    <option key={item}>{item}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>
            </div>

            {message && <div className="alert alert-danger">{message}</div>}
            {loading ? (
                <p>Loading incidents...</p>
            ) : incidents.length === 0 && user.role === "resident" ? (
                <div className="alert alert-light border mb-4">
                    <p className="mb-3">You have not reported a water issue yet.</p>
                    <Link className="btn btn-primary" to="/incidents/new">
                        Report an issue
                    </Link>
                </div>
            ) : (
                <IncidentTable incidents={incidents} />
            )}

            {user.role === "resident" && (
                <AccessRequestPanel user={user} onSubmitted={refreshUser} />
            )}
        </div>
    );
}

// Create or edit a resident incident.
export function IncidentFormPage() {
    const navigate = useNavigate();
    const [references, setReferences] = useState({ categories: [], service_areas: [] });
    const [form, setForm] = useState({
        title: "",
        description: "",
        landmark: "",
        priority: "Medium",
        category_id: "",
        service_area_id: ""
    });
    const [errors, setErrors] = useState({});
    const [message, setMessage] = useState("");
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        apiRequest("/reference.php")
            .then((result) => setReferences(result.data))
            .catch((error) => setMessage(error.message));
    }, []);

    function handleChange(event) {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setErrors({});
        setMessage("");
        setSubmitting(true);

        try {
            const result = await apiRequest("/incidents.php", {
                method: "POST",
                body: JSON.stringify({
                    ...form,
                    category_id: Number(form.category_id),
                    service_area_id: Number(form.service_area_id)
                })
            });
            navigate(`/incidents/${result.data.incident_id}`);
        } catch (requestError) {
            setMessage(requestError.message);
            setErrors(requestError.errors || {});
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="container py-4 narrow-page">
            <h1 className="h2">Report water incident</h1>
            <p className="text-secondary">Provide enough detail for the service team to locate and understand the problem.</p>
            {message && <div className="alert alert-danger">{message}</div>}
            <form className="card border-0 shadow-sm" onSubmit={handleSubmit} noValidate>
                <div className="card-body p-4">
                    <TextField label="Incident title" name="title" value={form.title} onChange={handleChange} error={errors.title} />
                    <div className="row g-3 mb-3">
                        <div className="col-md-6">
                            <label className="form-label" htmlFor="category_id">Category</label>
                            <select id="category_id" name="category_id" className="form-select" value={form.category_id} onChange={handleChange}>
                                <option value="">Select category</option>
                                {references.categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                            </select>
                            {errors.category_id && <div className="text-danger small">{errors.category_id}</div>}
                        </div>
                        <div className="col-md-6">
                            <label className="form-label" htmlFor="service_area_id">Service area</label>
                            <select id="service_area_id" name="service_area_id" className="form-select" value={form.service_area_id} onChange={handleChange}>
                                <option value="">Select area</option>
                                {references.service_areas.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                            </select>
                            {errors.service_area_id && <div className="text-danger small">{errors.service_area_id}</div>}
                        </div>
                    </div>
                    <div className="mb-3">
                        <label className="form-label" htmlFor="description">Description</label>
                        <textarea id="description" name="description" className="form-control" rows="5" value={form.description} onChange={handleChange} />
                        {errors.description && <div className="text-danger small">{errors.description}</div>}
                    </div>
                    <TextField label="Landmark" name="landmark" value={form.landmark} onChange={handleChange} error={errors.landmark} />
                    <div className="mb-3">
                        <label className="form-label" htmlFor="priority">Priority suggestion</label>
                        <select id="priority" name="priority" className="form-select" value={form.priority} onChange={handleChange}>
                            <option>Low</option>
                            <option>Medium</option>
                            <option>High</option>
                        </select>
                    </div>
                    <button className="btn btn-primary" disabled={submitting}>
                        {submitting ? "Submitting..." : "Submit incident"}
                    </button>
                </div>
            </form>
        </div>
    );
}

// Display one incident and role-specific actions.
export function IncidentDetailsPage() {
    const { id } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();
    const [incident, setIncident] = useState(null);
    const [history, setHistory] = useState([]);
    const [technicians, setTechnicians] = useState([]);
    const [message, setMessage] = useState("");
    const [form, setForm] = useState({
        technician_id: "",
        assignment_note: "",
        note: "",
        resolution_summary: "",
        edit_title: "",
        edit_description: "",
        edit_landmark: "",
        edit_priority: "Medium",
        feedback_comment: "",
        feedback_rating: "5"
    });

    async function loadIncident() {
        try {
            const result = await apiRequest(`/incidents.php?id=${id}`);
            setIncident(result.data.incident);
            setHistory(result.data.history);
            setForm((current) => ({
                ...current,
                edit_title: result.data.incident.title,
                edit_description: result.data.incident.description,
                edit_landmark: result.data.incident.landmark || "",
                edit_priority: result.data.incident.priority
            }));

            if (user.role === "officer" || user.role === "superadmin") {
                const references = await apiRequest("/reference.php");
                setTechnicians(references.data.technicians);
            }
        } catch (requestError) {
            setMessage(requestError.message);
        }
    }

    useEffect(() => {
        loadIncident();
    }, [id]);

    function handleChange(event) {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    }

    async function changeStatus(newStatus) {
        try {
            await apiRequest("/status.php", {
                method: "POST",
                body: JSON.stringify({
                    incident_id: Number(id),
                    new_status: newStatus,
                    note: form.note,
                    resolution_summary: form.resolution_summary
                })
            });
            setMessage(`Status changed to ${newStatus}.`);
            await loadIncident();
        } catch (requestError) {
            setMessage(requestError.message);
        }
    }

    async function assignTechnician(event) {
        event.preventDefault();

        try {
            await apiRequest("/assignments.php", {
                method: "POST",
                body: JSON.stringify({
                    incident_id: Number(id),
                    technician_id: Number(form.technician_id),
                    assignment_note: form.assignment_note
                })
            });
            setMessage("Technician assigned successfully.");
            await loadIncident();
        } catch (requestError) {
            setMessage(requestError.message);
        }
    }

    async function saveIncident(event) {
        event.preventDefault();

        try {
            await apiRequest(`/incidents.php?id=${id}`, {
                method: "PUT",
                body: JSON.stringify({
                    title: form.edit_title,
                    description: form.edit_description,
                    landmark: form.edit_landmark,
                    priority: form.edit_priority
                })
            });
            setMessage("Incident details updated successfully.");
            await loadIncident();
        } catch (requestError) {
            setMessage(requestError.message);
        }
    }

    async function cancelIncident() {
        if (!window.confirm("Cancel this incident?")) {
            return;
        }

        try {
            await apiRequest(`/incidents.php?id=${id}`, { method: "DELETE" });
            navigate("/dashboard");
        } catch (requestError) {
            setMessage(requestError.message);
        }
    }

    async function confirmSorted(event) {
        event.preventDefault();

        try {
            await apiRequest("/feedback.php", {
                method: "POST",
                body: JSON.stringify({
                    incident_id: Number(id),
                    feedback_rating: Number(form.feedback_rating),
                    feedback_comment: form.feedback_comment
                })
            });
            setMessage("Thank you. The issue is marked as sorted.");
            await loadIncident();
        } catch (requestError) {
            setMessage(requestError.message);
        }
    }

    if (!incident) {
        return <div className="container py-5">{message || "Loading incident..."}</div>;
    }

    return (
        <div className="container py-4">
            <div className="d-flex flex-wrap justify-content-between gap-2 align-items-start mb-4">
                <div>
                    <div className="text-secondary font-monospace">{incident.tracking_number}</div>
                    <h1 className="h2 mb-2">{incident.title}</h1>
                    <StatusBadge status={incident.status} />
                </div>
                <Link className="btn btn-outline-secondary" to="/dashboard">Back to dashboard</Link>
            </div>

            {message && <div className="alert alert-info">{message}</div>}

            <div className="row g-4">
                <div className="col-lg-8">
                    <div className="card border-0 shadow-sm mb-4">
                        <div className="card-body p-4">
                            <h2 className="h4">Incident details</h2>
                            <dl className="row mb-0">
                                <dt className="col-sm-4">Reporter</dt><dd className="col-sm-8">{incident.reporter_name}</dd>
                                <dt className="col-sm-4">Category</dt><dd className="col-sm-8">{incident.category_name}</dd>
                                <dt className="col-sm-4">Service area</dt><dd className="col-sm-8">{incident.service_area_name}</dd>
                                <dt className="col-sm-4">Landmark</dt><dd className="col-sm-8">{incident.landmark || "Not provided"}</dd>
                                <dt className="col-sm-4">Priority</dt><dd className="col-sm-8">{incident.priority}</dd>
                                <dt className="col-sm-4">Technician</dt><dd className="col-sm-8">{incident.technician_name || "Not assigned"}</dd>
                                <dt className="col-sm-4">Description</dt><dd className="col-sm-8 pre-wrap">{incident.description}</dd>
                                <dt className="col-sm-4">Resolution</dt><dd className="col-sm-8 pre-wrap">{incident.resolution_summary || "Not resolved"}</dd>
                                <dt className="col-sm-4">Time taken</dt>
                                <dd className="col-sm-8">{incident.time_taken || "Not sorted yet"}</dd>
                                <dt className="col-sm-4">Your feedback</dt>
                                <dd className="col-sm-8 pre-wrap">
                                    {incident.feedback_comment
                                        ? `${incident.feedback_rating}/5 · ${incident.feedback_comment}`
                                        : "No feedback yet"}
                                </dd>
                            </dl>
                        </div>
                    </div>

                    <div className="card border-0 shadow-sm">
                        <div className="card-body p-4">
                            <h2 className="h4">Status history</h2>
                            {history.length === 0 ? <p>No history available.</p> : (
                                <ol className="timeline mb-0">
                                    {history.map((item, index) => (
                                        <li key={`${item.created_at}-${index}`} className="mb-3">
                                            <strong>{item.old_status || "New"} → {item.new_status}</strong>
                                            <div>{item.changed_by_name} ({item.changed_by_role})</div>
                                            <div className="text-secondary small">{item.created_at}</div>
                                            {item.change_note && <div>{item.change_note}</div>}
                                        </li>
                                    ))}
                                </ol>
                            )}
                        </div>
                    </div>
                </div>

                <div className="col-lg-4">
                    <ActionPanel
                        incident={incident}
                        user={user}
                        form={form}
                        technicians={technicians}
                        onChange={handleChange}
                        onAssign={assignTechnician}
                        onStatus={changeStatus}
                        onSave={saveIncident}
                        onCancel={cancelIncident}
                        onSorted={confirmSorted}
                    />
                </div>
            </div>
        </div>
    );
}

// Render actions that match the current role and workflow status.
function ActionPanel({ incident, user, form, technicians, onChange, onAssign, onStatus, onSave, onCancel, onSorted }) {
    return (
        <div className="card border-0 shadow-sm">
            <div className="card-body p-4">
                <h2 className="h4">Available actions</h2>

                {(user.role === "resident" || user.role === "superadmin") && incident.status === "Submitted" && (
                    <form onSubmit={onSave}>
                        <label className="form-label" htmlFor="edit_title">Title</label>
                        <input
                            id="edit_title"
                            name="edit_title"
                            className="form-control mb-3"
                            value={form.edit_title}
                            onChange={onChange}
                        />

                        <label className="form-label" htmlFor="edit_description">Description</label>
                        <textarea
                            id="edit_description"
                            name="edit_description"
                            className="form-control mb-3"
                            rows="5"
                            value={form.edit_description}
                            onChange={onChange}
                        />

                        <label className="form-label" htmlFor="edit_landmark">Landmark</label>
                        <input
                            id="edit_landmark"
                            name="edit_landmark"
                            className="form-control mb-3"
                            value={form.edit_landmark}
                            onChange={onChange}
                        />

                        <label className="form-label" htmlFor="edit_priority">Priority</label>
                        <select
                            id="edit_priority"
                            name="edit_priority"
                            className="form-select mb-3"
                            value={form.edit_priority}
                            onChange={onChange}
                        >
                            <option>Low</option>
                            <option>Medium</option>
                            <option>High</option>
                        </select>

                        <button className="btn btn-primary w-100 mb-2">
                            Save changes
                        </button>
                        <button
                            className="btn btn-outline-danger w-100"
                            type="button"
                            onClick={onCancel}
                        >
                            Cancel incident
                        </button>
                    </form>
                )}

                {(user.role === "officer" || user.role === "superadmin") && incident.status === "Submitted" && (
                    <>
                        <textarea className="form-control mb-2" name="note" value={form.note} onChange={onChange} placeholder="Review note" />
                        <button className="btn btn-primary w-100 mb-2" type="button" onClick={() => onStatus("Under Review")}>Move to Under Review</button>
                        <button className="btn btn-outline-danger w-100" type="button" onClick={() => onStatus("Rejected")}>Reject incident</button>
                    </>
                )}

                {(user.role === "officer" || user.role === "superadmin") && incident.status === "Under Review" && (
                    <form onSubmit={onAssign}>
                        <label className="form-label" htmlFor="technician_id">Technician</label>
                        <select id="technician_id" name="technician_id" className="form-select mb-3" value={form.technician_id} onChange={onChange}>
                            <option value="">Select technician</option>
                            {technicians.map((item) => <option key={item.id} value={item.id}>{item.full_name}</option>)}
                        </select>
                        <label className="form-label" htmlFor="assignment_note">Assignment note</label>
                        <textarea id="assignment_note" name="assignment_note" className="form-control mb-3" value={form.assignment_note} onChange={onChange} />
                        <button className="btn btn-primary w-100">Assign technician</button>
                    </form>
                )}

                {(user.role === "technician" || user.role === "superadmin") && incident.status === "Assigned" && (
                    <>
                        <textarea className="form-control mb-3" name="note" value={form.note} onChange={onChange} placeholder="Work-start note" />
                        <button className="btn btn-warning w-100" type="button" onClick={() => onStatus("In Progress")}>Start work</button>
                    </>
                )}

                {(user.role === "technician" || user.role === "superadmin") && incident.status === "In Progress" && (
                    <>
                        <textarea className="form-control mb-3" name="note" value={form.note} onChange={onChange} placeholder="Completion note" />
                        <textarea className="form-control mb-3" name="resolution_summary" value={form.resolution_summary} onChange={onChange} placeholder="Resolution summary, at least 20 characters" />
                        <button className="btn btn-success w-100" type="button" onClick={() => onStatus("Resolved")}>Mark resolved</button>
                    </>
                )}

                {(user.role === "officer" || user.role === "superadmin") && incident.status === "Resolved" && (
                    <button className="btn btn-dark w-100" type="button" onClick={() => onStatus("Closed")}>Close incident</button>
                )}

                {(user.role === "resident" || user.role === "superadmin")
                    && !incident.sorted_at
                    && ["In Progress", "Resolved", "Closed"].includes(incident.status) && (
                    <form className="mt-3" onSubmit={onSorted}>
                        <p className="fw-semibold">Is this issue sorted?</p>
                        <label className="form-label" htmlFor="feedback_rating">Rating</label>
                        <select
                            id="feedback_rating"
                            name="feedback_rating"
                            className="form-select mb-3"
                            value={form.feedback_rating}
                            onChange={onChange}
                        >
                            <option value="5">5 · Excellent</option>
                            <option value="4">4 · Good</option>
                            <option value="3">3 · Fair</option>
                            <option value="2">2 · Poor</option>
                            <option value="1">1 · Very poor</option>
                        </select>
                        <label className="form-label" htmlFor="feedback_comment">How can this improve?</label>
                        <textarea
                            id="feedback_comment"
                            name="feedback_comment"
                            className="form-control mb-3"
                            rows="4"
                            value={form.feedback_comment}
                            onChange={onChange}
                            placeholder="What went well, and what should change next time?"
                        />
                        <button className="btn btn-success w-100">Mark as Sorted</button>
                    </form>
                )}

                {!["resident", "officer", "technician", "superadmin"].includes(user.role) && <p>No actions available.</p>}
            </div>
        </div>
    );
}

// Reusable Bootstrap authentication card.
function AuthCard({ title, children }) {
    return (
        <div className="container py-5 auth-page">
            <div className="card border-0 shadow-sm">
                <div className="card-body p-4">
                    <h1 className="h3 mb-4">{title}</h1>
                    {children}
                </div>
            </div>
        </div>
    );
}

// Reusable controlled text input with optional validation feedback.
function TextField({ label, name, type = "text", value, onChange, error }) {
    return (
        <div className="mb-3">
            <label className="form-label" htmlFor={name}>{label}</label>
            <input
                id={name}
                name={name}
                type={type}
                className={`form-control ${error ? "is-invalid" : ""}`}
                value={value}
                onChange={onChange}
                required
            />
            {error && <div className="invalid-feedback">{error}</div>}
        </div>
    );
}

// Reusable dashboard statistic card.
function SummaryCard({ label, value }) {
    return (
        <div className="col-6 col-lg-3">
            <div className="card border-0 shadow-sm h-100">
                <div className="card-body">
                    <div className="text-secondary small">{label}</div>
                    <div className="display-6 fw-semibold">{value}</div>
                </div>
            </div>
        </div>
    );
}

// Responsive incident table with detail links.
function IncidentTable({ incidents }) {
    if (incidents.length === 0) {
        return <div className="alert alert-light border">No incidents match the current filters.</div>;
    }

    return (
        <div className="table-responsive card border-0 shadow-sm">
            <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                    <tr>
                        <th>Tracking number</th>
                        <th>Incident</th>
                        <th>Status</th>
                        <th>Priority</th>
                        <th>Action</th>
                    </tr>
                </thead>
                <tbody>
                    {incidents.map((incident) => (
                        <tr key={incident.id}>
                            <td className="font-monospace">{incident.tracking_number}</td>
                            <td>
                                <div className="fw-semibold">{incident.title}</div>
                                <div className="small text-secondary">{incident.category_name} · {incident.service_area_name}</div>
                            </td>
                            <td><StatusBadge status={incident.status} /></td>
                            <td>{incident.priority}</td>
                            <td><Link className="btn btn-sm btn-outline-primary" to={`/incidents/${incident.id}`}>Open</Link></td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function AccessRequestPanel({ user, onSubmitted }) {
    const pending = user.pending_application;
    const [form, setForm] = useState({ requested_role: "", reason: "" });
    const [message, setMessage] = useState("");
    const [errors, setErrors] = useState({});
    const [submitting, setSubmitting] = useState(false);

    async function handleSubmit(event) {
        event.preventDefault();
        setMessage("");
        setErrors({});
        setSubmitting(true);

        try {
            const result = await apiRequest("/applications.php?action=apply", {
                method: "POST",
                body: JSON.stringify(form)
            });
            setMessage(result.message);
            await onSubmitted();
        } catch (requestError) {
            setMessage(requestError.message);
            setErrors(requestError.errors || {});
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="card border-0 shadow-sm mb-4 mt-4" id="access-request">
            <div className="card-body p-4">
                <h2 className="h5">Need extra access later?</h2>
                <p className="text-secondary">
                    Reporting an issue does not need extra permission. Use this only
                    if you need to review or handle other people&apos;s reports.
                </p>

                {pending ? (
                    <div className="alert alert-info mb-0">
                        Your request for <strong>{pending.requested_role}</strong> access
                        is waiting for review.
                    </div>
                ) : (
                    <form onSubmit={handleSubmit}>
                        {message && <div className="alert alert-info">{message}</div>}
                        <div className="mb-3">
                            <label className="form-label" htmlFor="requested_role">Access needed</label>
                            <select
                                id="requested_role"
                                name="requested_role"
                                className={`form-select ${errors.requested_role ? "is-invalid" : ""}`}
                                value={form.requested_role}
                                onChange={(event) => setForm((current) => ({
                                    ...current,
                                    requested_role: event.target.value
                                }))}
                            >
                                <option value="">Select access</option>
                                <option value="officer">Review and assign community reports</option>
                                <option value="technician">Handle assigned field work</option>
                            </select>
                            {errors.requested_role && (
                                <div className="invalid-feedback">{errors.requested_role}</div>
                            )}
                        </div>
                        <div className="mb-3">
                            <label className="form-label" htmlFor="reason">Why do you need this access?</label>
                            <textarea
                                id="reason"
                                name="reason"
                                className={`form-control ${errors.reason ? "is-invalid" : ""}`}
                                rows="4"
                                value={form.reason}
                                onChange={(event) => setForm((current) => ({
                                    ...current,
                                    reason: event.target.value
                                }))}
                            />
                            {errors.reason && <div className="invalid-feedback">{errors.reason}</div>}
                        </div>
                        <button className="btn btn-outline-primary" disabled={submitting}>
                            {submitting ? "Submitting..." : "Submit request"}
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
}

export function ApplicationsPage() {
    const [applications, setApplications] = useState([]);
    const [accounts, setAccounts] = useState([]);
    const [notes, setNotes] = useState({});
    const [roles, setRoles] = useState({});
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(true);

    async function loadApplications() {
        setLoading(true);
        setMessage("");

        try {
            const result = await apiRequest("/applications.php?action=list");
            setApplications(result.data.applications);
            setAccounts(result.data.users || []);
            const nextRoles = {};
            (result.data.users || []).forEach((account) => {
                nextRoles[account.id] = account.role;
            });
            setRoles(nextRoles);
        } catch (requestError) {
            setMessage(requestError.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadApplications();
    }, []);

    async function reviewApplication(applicationId, decision) {
        try {
            const result = await apiRequest("/applications.php?action=review", {
                method: "POST",
                body: JSON.stringify({
                    application_id: applicationId,
                    decision,
                    review_note: notes[applicationId] || ""
                })
            });
            setMessage(result.message);
            await loadApplications();
        } catch (requestError) {
            setMessage(requestError.message);
        }
    }

    async function upgradeAccount(event, userId) {
        event.preventDefault();

        try {
            const result = await apiRequest("/applications.php?action=upgrade", {
                method: "POST",
                body: JSON.stringify({
                    user_id: userId,
                    role: roles[userId]
                })
            });
            setMessage(result.message);
            await loadApplications();
        } catch (requestError) {
            setMessage(requestError.message);
        }
    }

    return (
        <div className="container py-4">
            <h1 className="h2 mb-2">Access applications</h1>
            <p className="text-secondary">
                Ministry of Water and Sanitation, Nairobi County office. Review
                resident requests and upgrade permissions.
            </p>
            {message && <div className="alert alert-info">{message}</div>}
            {loading && <p>Loading applications...</p>}

            <div className="card border-0 shadow-sm mb-4">
                <div className="card-body p-4">
                    <h2 className="h4">Pending and recent requests</h2>
                    {applications.length === 0 ? (
                        <p className="mb-0 text-secondary">No access requests yet.</p>
                    ) : (
                        <div className="table-responsive">
                            <table className="table align-middle">
                                <thead>
                                    <tr>
                                        <th>Applicant</th>
                                        <th>Requested access</th>
                                        <th>Reason</th>
                                        <th>Status</th>
                                        <th>Review</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {applications.map((item) => (
                                        <tr key={item.id}>
                                            <td>
                                                <div className="fw-semibold">{item.full_name}</div>
                                                <div className="small text-secondary">{item.email}</div>
                                                <div className="small text-secondary">Current: {item.applicant_role}</div>
                                            </td>
                                            <td>{item.requested_role}</td>
                                            <td className="pre-wrap">{item.reason}</td>
                                            <td><StatusBadge status={item.status} /></td>
                                            <td>
                                                {item.status === "Pending" ? (
                                                    <>
                                                        <textarea
                                                            className="form-control mb-2"
                                                            rows="2"
                                                            placeholder="Review note"
                                                            value={notes[item.id] || ""}
                                                            onChange={(event) => setNotes((current) => ({
                                                                ...current,
                                                                [item.id]: event.target.value
                                                            }))}
                                                        />
                                                        <div className="d-flex gap-2">
                                                            <button
                                                                className="btn btn-sm btn-success"
                                                                type="button"
                                                                onClick={() => reviewApplication(item.id, "Approved")}
                                                            >
                                                                Approve
                                                            </button>
                                                            <button
                                                                className="btn btn-sm btn-outline-danger"
                                                                type="button"
                                                                onClick={() => reviewApplication(item.id, "Rejected")}
                                                            >
                                                                Reject
                                                            </button>
                                                        </div>
                                                    </>
                                                ) : (
                                                    <div className="small text-secondary">
                                                        {item.reviewer_name || "Reviewed"}
                                                        {item.review_note ? `: ${item.review_note}` : ""}
                                                    </div>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            <div className="card border-0 shadow-sm ministry-card">
                <div className="card-body p-4">
                    <h2 className="h4">Upgrade an existing account</h2>
                    <p className="text-secondary">
                        Change a resident into officer or field staff without waiting
                        for a written request.
                    </p>
                    <div className="table-responsive">
                        <table className="table align-middle mb-0">
                            <thead>
                                <tr>
                                    <th>Account</th>
                                    <th>Current permission</th>
                                    <th>New permission</th>
                                </tr>
                            </thead>
                            <tbody>
                                {accounts.map((account) => (
                                    <tr key={account.id}>
                                        <td>
                                            <div className="fw-semibold">{account.full_name}</div>
                                            <div className="small text-secondary">{account.email}</div>
                                        </td>
                                        <td>{account.role}</td>
                                        <td>
                                            {account.role === "superadmin" ? (
                                                <span className="small text-secondary">Protected ministry account</span>
                                            ) : (
                                                <form
                                                    className="d-flex gap-2"
                                                    onSubmit={(event) => upgradeAccount(event, account.id)}
                                                >
                                                    <select
                                                        className="form-select"
                                                        value={roles[account.id] || account.role}
                                                        onChange={(event) => setRoles((current) => ({
                                                            ...current,
                                                            [account.id]: event.target.value
                                                        }))}
                                                    >
                                                        <option value="resident">resident</option>
                                                        <option value="officer">officer</option>
                                                        <option value="technician">technician</option>
                                                    </select>
                                                    <button className="btn btn-primary">Save</button>
                                                </form>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
}

export function ReportsPage() {
    const [summary, setSummary] = useState({
        total: 0,
        open_count: 0,
        sorted_count: 0,
        average_hours: null,
        average_rating: null
    });
    const [feedback, setFeedback] = useState([]);
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function loadReports() {
            try {
                const result = await apiRequest("/reports.php");
                setSummary(result.data.summary);
                setFeedback(result.data.feedback);
            } catch (requestError) {
                setMessage(requestError.message);
            } finally {
                setLoading(false);
            }
        }

        loadReports();
    }, []);

    return (
        <div className="container py-4">
            <h1 className="h2 mb-2">County reports</h1>
            <p className="text-secondary">
                Sorted issues, time taken, and resident feedback for improvement.
            </p>
            {message && <div className="alert alert-danger">{message}</div>}
            {loading ? <p>Loading reports...</p> : (
                <>
                    <div className="row g-3 mb-4">
                        <SummaryCard label="Total reports" value={summary.total} />
                        <SummaryCard label="Still open" value={summary.open_count} />
                        <SummaryCard label="Sorted" value={summary.sorted_count} />
                        <SummaryCard
                            label="Average rating"
                            value={summary.average_rating ? `${summary.average_rating}/5` : "—"}
                        />
                    </div>
                    <div className="alert alert-light border mb-4">
                        Average time to sort:{" "}
                        <strong>
                            {summary.average_hours !== null
                                ? `${summary.average_hours} hour(s)`
                                : "No sorted issues yet"}
                        </strong>
                    </div>
                    <div className="card border-0 shadow-sm">
                        <div className="card-body p-4">
                            <h2 className="h4">Feedback loop</h2>
                            {feedback.length === 0 ? (
                                <p className="mb-0 text-secondary">No resident feedback yet.</p>
                            ) : (
                                <div className="table-responsive">
                                    <table className="table align-middle mb-0">
                                        <thead>
                                            <tr>
                                                <th>Tracking</th>
                                                <th>Area</th>
                                                <th>Time taken</th>
                                                <th>Rating</th>
                                                <th>Comment</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {feedback.map((item) => (
                                                <tr key={item.tracking_number}>
                                                    <td className="font-monospace">{item.tracking_number}</td>
                                                    <td>{item.service_area_name}</td>
                                                    <td>{item.time_taken || "—"}</td>
                                                    <td>{item.feedback_rating}/5</td>
                                                    <td className="pre-wrap">{item.feedback_comment}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}

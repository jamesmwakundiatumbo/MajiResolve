/**
 * MajiResolve route composition.
 * Components, composition, JSX and conditional rendering.
 * React Router implements public and private routes.
 */
// Import React Router components.
import {
    HashRouter,
    Navigate,
    Route,
    Routes
} from "react-router-dom";

// Import shared authentication and reusable layout components.
import { AuthProvider } from "./AuthContext.jsx";
import { Layout, ProtectedRoute } from "./components.jsx";

// Import complete route pages.
import {
    DashboardPage,
    ForgotPasswordPage,
    HomePage,
    IncidentDetailsPage,
    IncidentFormPage,
    LoginPage,
    RegisterPage,
    ResetPasswordPage,
    ApplicationsPage,
    ReportsPage
} from "./pages.jsx";

// Define the complete component-driven route map.
export default function App() {
    return (
        <HashRouter>
            <AuthProvider>
                <Routes>
                    <Route element={<Layout />}>
                        <Route index element={<HomePage />} />
                        <Route path="login" element={<LoginPage />} />
                        <Route path="register" element={<RegisterPage />} />
                        <Route path="forgot-password" element={<ForgotPasswordPage />} />
                        <Route path="reset-password" element={<ResetPasswordPage />} />

                        <Route
                            path="dashboard"
                            element={
                                <ProtectedRoute>
                                    <DashboardPage />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="applications"
                            element={
                                <ProtectedRoute roles={["superadmin"]}>
                                    <ApplicationsPage />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="reports"
                            element={
                                <ProtectedRoute roles={["superadmin"]}>
                                    <ReportsPage />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="incidents/new"
                            element={
                                <ProtectedRoute roles={["resident"]}>
                                    <IncidentFormPage />
                                </ProtectedRoute>
                            }
                        />

                        <Route
                            path="incidents/:id"
                            element={
                                <ProtectedRoute>
                                    <IncidentDetailsPage />
                                </ProtectedRoute>
                            }
                        />

                        <Route path="*" element={<Navigate to="/" replace />} />
                    </Route>
                </Routes>
            </AuthProvider>
        </HashRouter>
    );
}

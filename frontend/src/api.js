/**
 * Shared communication between React and the PHP API.
 * CLASS CONCEPTS: functions, variables, conditions, objects and JSON.
 * PROJECT EXTENSION: Fetch and CSRF protection support the complete system.
 */
/**
 * Shared Fetch API helper.
 *
 * It keeps JSON parsing, PHP-session cookies, error handling and
 * CSRF headers in one place so pages do not repeat the same code.
 */

// Vite forwards /api requests to the PHP files running in XAMPP.
const API_BASE = "/api";

// Store the server-generated CSRF token in JavaScript memory.
let csrfToken = "";

// Replace the token after login, registration or session restoration.
export function setCsrfToken(token) {
    csrfToken = token || "";
}

// Send one request and return the decoded JSON response.
export async function apiRequest(path, options = {}) {
    // Use GET when the caller does not provide another method.
    const method = (options.method || "GET").toUpperCase();

    // Create a Headers object from optional caller headers.
    const headers = new Headers(options.headers || {});

    // Mark request bodies as JSON.
    if (options.body && !headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
    }

    // Protect authenticated state-changing requests against CSRF.
    if (!["GET", "HEAD", "OPTIONS"].includes(method) && csrfToken) {
        headers.set("X-CSRF-Token", csrfToken);
    }

    // Send the HTTP request and include the PHP session cookie.
    const response = await fetch(`${API_BASE}${path}`, {
        ...options,
        method,
        headers,
        credentials: "include"
    });

    // Read the server result as JSON.
    const result = await response.json();

    // Convert unsuccessful HTTP responses into JavaScript Error objects.
    if (!response.ok) {
        const error = new Error(result.message || "The request failed.");
        error.status = response.status;
        error.errors = result.errors || {};
        throw error;
    }

    // Return successful data to the calling page.
    return result;
}

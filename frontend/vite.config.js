// Import Vite's configuration helper.
import { defineConfig } from "vite";

// Import the official React plugin for JSX transformation.
import react from "@vitejs/plugin-react";

// Export the development and build configuration.
export default defineConfig({
    // Enable React JSX and Fast Refresh.
    plugins: [react()],

    // Use relative paths in the final production build.
    base: "./",

    // Forward /api requests from Vite to XAMPP Apache.
    server: {
        proxy: {
            "/api": {
                target: "http://localhost",
                changeOrigin: true,
                rewrite: (path) => path.replace(
                    /^\/api/,
                    "/MajiResolve/backend/api"
                )
            }
        }
    }
});

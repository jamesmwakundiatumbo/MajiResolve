/**
 * MajiResolve React entry point.
 * ReactDOM mounting, the root element, imports and modules.
 * Vite performs the JSX build process.
 */
// Import React's development checking wrapper.
import { StrictMode } from "react";

// Import the modern browser mounting function.
import { createRoot } from "react-dom/client";

// Import Bootstrap's responsive CSS and interactive JavaScript.
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap/dist/js/bootstrap.bundle.min.js";

// Import the small project-specific style file.
import "./styles.css";

// Import the top-level application component.
import App from "./App.jsx";

// Find the HTML mount node created in index.html.
const rootElement = document.getElementById("root");

// Create a React root and render the application into the browser page.
createRoot(rootElement).render(
    <StrictMode>
        <App />
    </StrictMode>
);

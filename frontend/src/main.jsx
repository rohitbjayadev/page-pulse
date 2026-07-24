import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles/index.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <div className="bg-scene" aria-hidden="true">
      <span className="bg-scene__blob bg-scene__blob--a" />
      <span className="bg-scene__blob bg-scene__blob--b" />
      <span className="bg-scene__blob bg-scene__blob--c" />
    </div>
    <App />
  </StrictMode>
);

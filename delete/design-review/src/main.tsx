import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./app/App";
import "./styles/globals.css";
import "./styles/components.css";
import "./styles/design-two.css";
import "./styles/design-three.css";
import "./styles/design-four.css";
import "./styles/design-five.css";
import "./styles/navigation-variants.css";

const root = document.getElementById("root");
if (!root) throw new Error("Missing application root");

createRoot(root).render(<StrictMode><App /></StrictMode>);

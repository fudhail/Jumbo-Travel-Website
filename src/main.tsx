import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./app/App";
import { QueryClientProvider } from "@tanstack/react-query";
import { createAppQueryClient } from "./app/queryClient";
import "./styles/globals.css";
import "./styles/components.css";
import "./styles/site.css";
import "./styles/navigation.css";
import "./styles/theme.css";

const root = document.getElementById("root");
if (!root) throw new Error("Missing application root");

createRoot(root).render(<StrictMode><QueryClientProvider client={createAppQueryClient()}><App /></QueryClientProvider></StrictMode>);

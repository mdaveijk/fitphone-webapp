import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Onboarding } from "./components/Onboarding";
import "./styles.css";
import "./onboarding.css";

const path = window.location.pathname.replace(/\/$/, "");

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Onboarding path={path} />
  </StrictMode>,
);

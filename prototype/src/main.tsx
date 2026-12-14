import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { AppRoutes } from "./AppRoutes";
import { ThemeProvider } from "./components/ThemeToggle";
import "./styles.css";
import "./onboarding.css";
import "./app-tabs.css";
import "./work-screens.css";
import "./month-calendar.css";
import "./journal.css";
import "./topics.css";
import "./choose.css";
import "./day-habits.css";
import "./check.css";
import "./challenge.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </ThemeProvider>
  </StrictMode>,
);

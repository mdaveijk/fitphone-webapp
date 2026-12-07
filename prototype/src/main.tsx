import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AppTabs } from "./components/AppTabs";
import { Onboarding } from "./components/Onboarding";
import { HOME_PATH, JOURNAL_PATH, KNOWLEDGE_PATH, STEPS_PATH } from "./lib/navigation";
import { hasCompletedOnboarding } from "./lib/onboarding-profile";
import "./styles.css";
import "./onboarding.css";
import "./app-tabs.css";
import "./work-screens.css";
import "./topics.css";

const path = window.location.pathname.replace(/\/$/, "");
const appPath = !path && hasCompletedOnboarding() ? HOME_PATH : path;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {[HOME_PATH, STEPS_PATH, JOURNAL_PATH, KNOWLEDGE_PATH].includes(appPath) ? (
      <AppTabs path={appPath} />
    ) : (
      <Onboarding path={path} />
    )}
  </StrictMode>,
);

import { ArrowRight, BookOpen, ChartNoAxesColumn, ChevronRight, CircleHelp, Footprints, House, LibraryBig, Settings } from "lucide-react";
import { Link, NavLink, Outlet } from "react-router";
import { FITPHONE_STEPS } from "../lib/fitphone-steps";
import { FROM_STEPS, HOME_PATH, JOURNAL_PATH, KNOWLEDGE_PATH, METHOD_PATH, SETTINGS_PATH, STEPS_PATH, WELCOME_PATH } from "../lib/navigation";
import { readOnboardingName } from "../lib/onboarding-profile";
import { loadMeasurements } from "../lib/storage";
import { getWellbeing } from "../lib/wellbeing";
import { Icon } from "./Icon";
import { formatDuration } from "./Overview";
import { KnowledgeScreen } from "./KnowledgeScreen";
import { ThemeToggle } from "./ThemeToggle";
import { JournalScreen } from "./WellbeingScreens";

export const APP_TABS = [
  { href: HOME_PATH, label: "Home", icon: House, Screen: Home },
  { href: STEPS_PATH, label: "Stappen", icon: Footprints, Screen: Steps },
  { href: JOURNAL_PATH, label: "Dagboek", icon: BookOpen, Screen: JournalScreen },
  { href: KNOWLEDGE_PATH, label: "Kennis", icon: LibraryBig, Screen: KnowledgeScreen },
] as const;

function readActivity() {
  try {
    return loadMeasurements();
  } catch {
    return null;
  }
}

function Home() {
  const activity = readActivity();
  const name = readOnboardingName();
  const latest = activity?.[0];
  const wellbeing = getWellbeing();
  const hasGoals = Boolean(wellbeing.goals?.length);
  const hasReflections = Boolean(Object.keys(wellbeing.reflections ?? {}).length);
  const hasJournal = Boolean(Object.keys(wellbeing.journal ?? {}).length);
  const hasOtherActivity = hasGoals || wellbeing.challenge || hasReflections || hasJournal;

  return (
    <>
      <h1 className="fitphone-heading">{name ? `Welkom, ${name}!` : "Welkom terug"}</h1>
      {hasGoals && <section className="work-panel fitphone-card"><h2>Jouw doelen</h2><p>{wellbeing.goals?.join(", ")}</p></section>}
      {wellbeing.challenge && <section className="work-panel fitphone-card"><h2>Jouw challenge</h2><p>{wellbeing.challenge.action}</p></section>}
      {(hasOtherActivity || latest) && <Link className="onboarding-action onboarding-primary fitphone-cta" to={JOURNAL_PATH}><Icon glyph={BookOpen} size="button" /> Vul je dagboek in</Link>}
      <section className="fitphone-card home-activity">
        <span className="onboarding-step-icon">
          <Icon glyph={ChartNoAxesColumn} size="category" />
        </span>
        {latest ? (
          <div>
            <h2>Laatste meting</h2>
            <time dateTime={latest.date}>
              {new Intl.DateTimeFormat("nl-NL", { dateStyle: "long" }).format(new Date(`${latest.date}T12:00:00`))}
            </time>
            {latest.screenTimeMinutes !== null && (
              <p>{formatDuration(latest.screenTimeMinutes)} schermtijd</p>
            )}
          </div>
        ) : activity && !hasOtherActivity ? (
          <div>
            <h2>Nog geen activiteit</h2>
            <p>Kies een stap om aan de slag te gaan.</p>
          </div>
        ) : !activity ? (
          <h2>Je activiteit kon niet worden geladen</h2>
        ) : <h2>{hasReflections ? "Reflectie opgeslagen" : hasJournal ? "Dagboek ingevuld" : "Je volgende stap"}</h2>}
        <Link className="onboarding-action onboarding-primary fitphone-cta" to={STEPS_PATH}>
          Naar Stappen <Icon glyph={ArrowRight} size="button" />
        </Link>
      </section>
      <Link className="onboarding-video home-welcome-link" to={WELCOME_PATH}>
        <span>Bekijk het welkomstscherm</span>
      </Link>
    </>
  );
}

function Steps() {
  const activity = readActivity();
  const wellbeing = getWellbeing();
  const hasOtherActivity = wellbeing.goals?.length || wellbeing.challenge || Object.keys(wellbeing.journal ?? {}).length || Object.keys(wellbeing.reflections ?? {}).length;
  const showIntro = activity?.length === 0 && !hasOtherActivity;

  return (
    <>
      {/* <h1 className="fitphone-heading">Stappen</h1> TODO: uncertain whether needed */}
      {showIntro && (
        <section className="fitphone-card steps-intro">
          <Icon glyph={CircleHelp} size="navigation" />
          <div>
            <h2>Nieuw bij Fitphone?</h2>
            <p>Begin met het ontdekken van je smartphonegebruik.</p>
            <Link className="onboarding-action onboarding-primary fitphone-cta" to={`${METHOD_PATH}${FROM_STEPS}`}>
              Help mij op weg
            </Link>
          </div>
        </section>
      )}
      <ol className="fitphone-step-list">
        {FITPHONE_STEPS.map(({ href, title, icon, description }) => (
          <li key={href}>
            <Link className="fitphone-card fitphone-step" to={`${href}${FROM_STEPS}`}>
              <span className="onboarding-step-icon"><Icon glyph={icon} size="category" /></span>
              <div>
                <strong>{title}</strong>
                <p>{description}</p>
              </div>
              <Icon glyph={ChevronRight} />
            </Link>
          </li>
        ))}
      </ol>
    </>
  );
}

export function AppTabs() {
  return (
    <div className="onboarding fitphone-app">
      <div className="onboarding-shell fitphone-shell">
        <header className="fitphone-topbar fitphone-header">
          <div className="fitphone-branding">
            <Link className="onboarding-brand" to={HOME_PATH}>
              <img src="/fitphone-logo.png" width="32" height="32" alt="" />
              Fitphone
            </Link>
            <ThemeToggle />
          </div>
          <Link className="settings-link" to={SETTINGS_PATH} aria-label="Instellingen"><Icon glyph={Settings} size="navigation" /></Link>
        </header>
        <main className="fitphone-content">
          <Outlet />
        </main>
        <nav className="fitphone-tabs" aria-label="Hoofdnavigatie">
          {APP_TABS.map(({ href, label, icon }) => (
            <NavLink key={href} to={href}>
              <Icon glyph={icon} size="navigation" />
              {label}
            </NavLink>
          ))}
        </nav>
      </div>
    </div>
  );
}

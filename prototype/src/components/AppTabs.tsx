import { BookOpen, ChartNoAxesColumn, ChevronRight, CircleHelp, Footprints, House, LibraryBig, Settings } from "lucide-react";
import { Link, NavLink, Outlet } from "react-router";
import { challengeGoals, getChallenges, isActiveChallenge } from "../lib/challenge-store";
import { FITPHONE_STEPS } from "../lib/fitphone-steps";
import { CHALLENGE_PATH, FROM_STEPS, HOME_PATH, JOURNAL_PATH, KNOWLEDGE_PATH, METHOD_PATH, SETTINGS_PATH, STEPS_PATH, challengeReviewPath, newChallengePath } from "../lib/navigation";
import { readOnboardingName } from "../lib/onboarding-profile";
import { loadMeasurements } from "../lib/storage";
import { localDate } from "../lib/validation";
import { DayHabitsHomeCard } from "./DayHabitsHomeCard";
import { Icon } from "./Icon";
import { JournalScreen } from "./JournalScreen";
import { formatDuration } from "./Overview";
import { KnowledgeScreen } from "./KnowledgeScreen";
import { useWellbeing } from "./useWellbeing";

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
  const wellbeing = useWellbeing();
  const goals = challengeGoals(wellbeing);
  const challenges = getChallenges(wellbeing).filter((record) => isActiveChallenge(record));
  const journalComplete = wellbeing.dailyJournal?.[localDate()] !== undefined;

  return (
    <>
      <h1 className="fitphone-heading">{name ? `Welkom, ${name}!` : "Welkom terug"}</h1>
      <DayHabitsHomeCard />
      {goals.length > 0 && <section className="work-panel fitphone-card">
        <h2>Jouw doelen</h2>
        <ul className="challenge-list challenge-related">
          {goals.map((goal) => <li key={goal.id}>
            <p>{goal.label}</p>
            <Link to={newChallengePath("?van=home", { goalId: goal.id })}
              aria-label={`Kies een challenge voor dit doel: ${goal.label}`}>Kies een challenge bij dit doel</Link>
          </li>)}
        </ul>
      </section>}
      {challenges.length > 0 && <section className="work-panel fitphone-card">
        <h2>Mijn challenges</h2>
        <ul className="challenge-list challenge-related">
          {challenges.slice(0, 3).map((record) => <li key={record.id}>
            <Link to={challengeReviewPath(record.id, "?van=home")}>{record.title}</Link>
            <p>{record.commitments[0]}</p>
          </li>)}
        </ul>
        <Link className="work-text-button" to={`${CHALLENGE_PATH}?van=home`}>Naar mijn challenges</Link>
      </section>}
      {(latest || !activity) && (
        <section className="fitphone-card home-activity">
          <span className="onboarding-step-icon"><Icon glyph={ChartNoAxesColumn} size="category" /></span>
          {latest ? (
            <div>
              <h2>Laatste meting</h2>
              <time dateTime={latest.date}>
                {new Intl.DateTimeFormat("nl-NL", { dateStyle: "long" }).format(new Date(`${latest.date}T12:00:00`))}
              </time>
              {latest.screenTimeMinutes !== null && (
                <p>{formatDuration(latest.screenTimeMinutes)} schermtijd{latest.period === "weekly" ? " per dag" : ""}</p>
              )}
            </div>
          ) : <h2>Je metingen konden niet worden geladen</h2>}
        </section>
      )}
      <Link className="fitphone-card fitphone-step" to={JOURNAL_PATH}>
        <span className="onboarding-step-icon"><Icon glyph={BookOpen} size="category" /></span>
        <div><strong>Dagboek</strong><p>{journalComplete ? "Vandaag ingevuld" : "Jouw dagelijkse reflectie"}</p></div>
        <Icon glyph={ChevronRight} />
      </Link>
    </>
  );
}

function Steps() {
  const activity = readActivity();
  const wellbeing = useWellbeing();
  const hasOtherActivity = wellbeing.goals?.length || wellbeing.personalGoals?.length || getChallenges(wellbeing).length || wellbeing.dayHabits?.assessment
    || Object.keys(wellbeing.journal ?? {}).length || Object.keys(wellbeing.dailyJournal ?? {}).length || Object.keys(wellbeing.reflections ?? {}).length;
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
    <div className="onboarding fitphone-viewport">
      <div className="onboarding-shell fitphone-shell">
        <header className="fitphone-topbar fitphone-header">
          <Link className="onboarding-brand" to={HOME_PATH}>
            <img src="/fitphone-logo.png" width="32" height="32" alt="" />
            Fitphone
          </Link>
          <Link className="settings-link" to={SETTINGS_PATH} aria-label="Instellingen"><Icon glyph={Settings} size="navigation" /></Link>
        </header>
        <main className="fitphone-content fitphone-scroll">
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

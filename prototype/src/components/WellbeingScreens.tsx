import {
  Check,
  CircleAlert,
  CircleHelp,
  Info,
  ShieldCheck,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { getChallenges, isActiveChallenge } from "../lib/challenge-store";
import { METHOD_PATH, NAME_PATH, WELCOME_PATH, challengeReviewPath } from "../lib/navigation";
import { localDate } from "../lib/validation";
import { getGoalSummaries, saveWellbeing, type Reflection } from "../lib/wellbeing";
import { useDaySuffix } from "./DayHabitControls";
import { Icon } from "./Icon";
import { ThemeToggle } from "./ThemeToggle";
import { useWellbeing } from "./useWellbeing";

function useSaveFeedback() {
  const [message, setMessage] = useState<{ text: string; error: boolean }>();
  function save(action: () => void, text: string) {
    try { action(); setMessage({ text, error: false }); }
    catch { setMessage({ text: "Opslaan is niet gelukt. Je invoer is behouden.", error: true }); }
  }
  return {
    save,
    feedback: message && (
      <p className="work-feedback with-inline-icon" role={message.error ? "alert" : "status"}>
        <Icon glyph={message.error ? CircleAlert : Check} />
        <span>{message.text}</span>
      </p>
    ),
  };
}

const reflectionFields = { learned: "Wat heb je geleerd?", helped: "Wat heeft je geholpen?", next: "Hoe wil je verder?" };

export function ChangeScreen() {
  const today = localDate();
  const suffix = useDaySuffix();
  const data = useWellbeing();
  const goals = getGoalSummaries(data);
  const challenges = getChallenges(data).filter((record) => isActiveChallenge(record));
  const [reflection, setReflection] = useState<Reflection>(() => data.reflections?.[today] ?? { learned: "", helped: "", next: "" });
  const { save, feedback } = useSaveFeedback();
  return (
    <form className="work-form" onSubmit={(event) => {
      event.preventDefault();
      save(() => saveWellbeing((current) => ({ reflections: { ...current.reflections, [today]: reflection } })), "Je reflectie is opgeslagen.");
    }}>
      <h2>Hoe blijf ik smartfit?</h2>
      {goals.length > 0 && <div className="work-panel fitphone-card"><h3>Gekozen doelen</h3><p>{goals.join(" · ")}</p></div>}
      {challenges.length > 0 && <section className="work-panel fitphone-card">
        <h3>Mijn challenges</h3>
        <ul className="challenge-list challenge-related">
          {challenges.map((challenge) => <li key={challenge.id}><Link to={challengeReviewPath(challenge.id, suffix)}>{challenge.title}</Link></li>)}
        </ul>
      </section>}
      {(Object.keys(reflectionFields) as Array<keyof Reflection>).map((field) => (
        <label key={field} className="work-field">{reflectionFields[field]}<textarea rows={2} value={reflection[field]} onChange={(event) => setReflection({ ...reflection, [field]: event.target.value })} /></label>
      ))}
      {feedback}
      <button className="onboarding-action onboarding-primary" disabled={!Object.values(reflection).some((value) => value.trim())}>Reflectie opslaan</button>
    </form>
  );
}

export function SettingsScreen() {
  return (
    <div className="feature-list">
      <section className="work-panel fitphone-card settings-theme">
        <h2>Donkere modus</h2>
        <ThemeToggle />
      </section>
      <details className="work-panel fitphone-card"><summary><span className="with-inline-icon"><Icon glyph={ShieldCheck} /> Privacy</span></summary><p>Je naam, metingen en andere Fitphone-gegevens worden lokaal in deze browser opgeslagen.</p></details>
      <details className="work-panel fitphone-card">
        <summary><span className="with-inline-icon"><Icon glyph={CircleHelp} /> Hulp</span></summary>
        <div className="settings-help-links">
          <Link to={METHOD_PATH}>Hoe werkt het?</Link>
          <Link to={WELCOME_PATH}>Bekijk het welkomstscherm</Link>
        </div>
      </details>
      <details className="work-panel fitphone-card"><summary><span className="with-inline-icon"><Icon glyph={Info} /> Over Fitphone</span></summary><p>Fitphone helpt je om bewuster met je smartphone om te gaan.</p></details>
      <Link className="onboarding-action onboarding-secondary" to={NAME_PATH}>Naam aanpassen</Link>
    </div>
  );
}

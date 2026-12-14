import {
  Annoyed,
  Bell,
  Check,
  ChevronRight,
  CircleAlert,
  CircleHelp,
  Frown,
  Info,
  Laugh,
  Meh,
  Moon,
  Settings,
  ShieldCheck,
  Smile,
  Smartphone,
  Sunrise,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { CHALLENGE_DETAIL_PATH, CHALLENGE_PATH, METHOD_PATH, NAME_PATH, WELCOME_PATH, getStepsSuffix } from "../lib/navigation";
import { localDate } from "../lib/validation";
import { challengeCategories, getGoalSummaries, getWellbeing, saveWellbeing, type JournalEntry, type Reflection } from "../lib/wellbeing";
import { DayChallengeCard } from "./DayChallengeScreens";
import { Icon } from "./Icon";
import { ThemeToggle } from "./ThemeToggle";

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

const challengeIcons: Record<(typeof challengeCategories)[number]["id"], LucideIcon> = {
  notifications: Bell,
  appAccess: Settings,
  habit: Smartphone,
  sleep: Moon,
  morning: Sunrise,
  together: Users,
};

export function ChallengeScreen() {
  const [wellbeing] = useState(getWellbeing);
  const [active, setActive] = useState(wellbeing.challenge);
  const [search] = useSearchParams();
  const suffix = getStepsSuffix(search);
  const { save, feedback } = useSaveFeedback();
  return (
    <>
      <DayChallengeCard data={wellbeing.dayHabits ?? {}} />
      <section className="work-panel fitphone-card">
        <h2>Mijn challenges</h2>
        {active ? (
          <>
            <p>{active.action}</p>
            <p>{active.endsAt > Date.now() ? "Challenge loopt" : "De 24 uur zijn voorbij"}</p>
            <button type="button" className="work-text-button" onClick={() => save(() => {
              saveWellbeing(() => ({ challenge: null }));
              setActive(null);
            }, "Challenge verwijderd.")}>Verwijder challenge</button>
          </>
        ) : <p>Je hebt nog geen challenge uit de onderstaande categorieën gekozen.</p>}
        {feedback}
      </section>
      <section className="feature-list">
        <h2>Challenges per categorie</h2>
        {challengeCategories.map(({ id, title }, index) => {
          const params = new URLSearchParams(suffix);
          params.set("categorie", String(index));
          return <Link key={title} className="fitphone-card fitphone-step" to={`${CHALLENGE_DETAIL_PATH}?${params}`}>
            <Icon glyph={challengeIcons[id]} size="category" /><strong>{title}</strong><Icon glyph={ChevronRight} />
          </Link>;
        })}
      </section>
    </>
  );
}

export function ChallengeDetail() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const index = Number(params.get("categorie") ?? "NaN");
  const challenge = challengeCategories[index] ?? challengeCategories[2];
  const current = getWellbeing();
  const goals = getGoalSummaries(current);
  const { save, feedback } = useSaveFeedback();

  return (
    <>
      <p>Ga 24 uur aan de slag met een concrete uitdaging.</p>
      {goals.length > 0 && <div className="work-panel fitphone-card"><h2>Jouw doelen</h2><p>{goals.join(" · ")}</p></div>}
      <div className="work-panel fitphone-card"><h2 className="with-inline-icon"><Icon glyph={challengeIcons[challenge.id]} /> Challenge</h2><p>{challenge.action}</p><p>Duur: 24 uur</p></div>
      {current.challenge && <p>Een nieuwe challenge vervangt je huidige challenge.</p>}
      {feedback}
      <button type="button" className="onboarding-action onboarding-primary" onClick={() => save(() => {
        saveWellbeing(() => ({ challenge: { action: challenge.action, endsAt: Date.now() + 24 * 60 * 60 * 1000 } }));
        navigate(`${CHALLENGE_PATH}${getStepsSuffix(params)}`);
      }, "Challenge gestart.")}>Start challenge</button>
    </>
  );
}

const reflectionFields = { learned: "Wat heb je geleerd?", helped: "Wat heeft je geholpen?", next: "Hoe wil je verder?" };

export function ChangeScreen() {
  const today = localDate();
  const data = getWellbeing();
  const goals = getGoalSummaries(data);
  const [reflection, setReflection] = useState<Reflection>(() => data.reflections?.[today] ?? { learned: "", helped: "", next: "" });
  const { save, feedback } = useSaveFeedback();
  return (
    <form className="work-form" onSubmit={(event) => {
      event.preventDefault();
      save(() => saveWellbeing((current) => ({ reflections: { ...current.reflections, [today]: reflection } })), "Je reflectie is opgeslagen.");
    }}>
      <h2>Hoe blijf ik smartfit?</h2>
      {goals.length > 0 && <div className="work-panel fitphone-card"><h3>Gekozen doelen</h3><p>{goals.join(" · ")}</p></div>}
      {data.challenge && <div className="work-panel fitphone-card"><h3>Challenge</h3><p>{data.challenge.action}</p></div>}
      {(Object.keys(reflectionFields) as Array<keyof Reflection>).map((field) => (
        <label key={field} className="work-field">{reflectionFields[field]}<textarea rows={2} value={reflection[field]} onChange={(event) => setReflection({ ...reflection, [field]: event.target.value })} /></label>
      ))}
      {feedback}
      <button className="onboarding-action onboarding-primary" disabled={!Object.values(reflection).some((value) => value.trim())}>Reflectie opslaan</button>
    </form>
  );
}

const questions = [
  { field: "challenges", label: "Tevreden over je challenges?" },
  { field: "mood", label: "Hoe voel je je?" },
  { field: "screenUse", label: "Hoe gezond was je schermgebruik?" },
  { field: "goals", label: "Tevreden over je doelen?" },
] as const;
const moods = [Frown, Annoyed, Meh, Smile, Laugh] as const;

export function JournalScreen() {
  const today = localDate();
  const [entry, setEntry] = useState<JournalEntry>(() => getWellbeing().journal?.[today] ?? {});
  const { save, feedback } = useSaveFeedback();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    save(() => saveWellbeing((current) => ({ journal: { ...current.journal, [today]: entry } })), "Je dagboek is opgeslagen.");
  }

  return (
    <>
      <h1 className="fitphone-heading">Hoe was jouw dag?</h1>
      <form className="work-form journal-form" onSubmit={submit}>
        {questions.map(({ field, label }) => (
          <fieldset className="work-fieldset" key={field}>
            <legend>{label}</legend>
            <div className="rating-grid">
              {Array.from({ length: field === "mood" ? moods.length : 10 }, (_, index) => index + 1).map((value) => (
                <label key={value}>
                  <input type="radio" name={field} value={value} checked={entry[field] === value} onChange={() => setEntry({ ...entry, [field]: value })} aria-label={`${value} van ${field === "mood" ? 5 : 10}`} />
                  <span aria-hidden="true">{field === "mood" ? <Icon glyph={moods[value - 1]} size="button" /> : value}</span>
                </label>
              ))}
            </div>
          </fieldset>
        ))}
        {feedback}
        <button className="onboarding-action onboarding-primary" disabled={!Object.keys(entry).length}>Opslaan</button>
      </form>
    </>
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

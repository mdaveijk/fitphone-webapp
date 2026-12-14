import {
  Annoyed,
  Bell,
  BookOpen,
  BriefcaseBusiness,
  Check,
  ChevronRight,
  CircleAlert,
  CircleHelp,
  Dumbbell,
  Flag,
  Frown,
  GraduationCap,
  House,
  Info,
  Laugh,
  Meh,
  Moon,
  Palette,
  Pencil,
  Plus,
  Settings,
  ShieldCheck,
  Smile,
  Smartphone,
  Sprout,
  Sunrise,
  Target,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { CHALLENGE_DETAIL_PATH, CHALLENGE_PATH, DAY_CHOOSE_PATH, METHOD_PATH, NAME_PATH, WELCOME_PATH, getStepsSuffix } from "../lib/navigation";
import { localDate } from "../lib/validation";
import { challengeCategories, getWellbeing, goals, saveWellbeing, type JournalEntry, type Reflection } from "../lib/wellbeing";
import { DayChallengeCard, changeHabitDescription, changeHabitTitle } from "./DayChallengeScreens";
import { useDaySuffix } from "./DayHabitControls";
import { Icon } from "./Icon";
import { ThemeToggle } from "./ThemeToggle";
import { TopicCard, type TopicTheme } from "./TopicCard";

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

const goalThemes: Record<(typeof goals)[number], { theme: TopicTheme; icon: LucideIcon }> = {
  Studie: { theme: "peach", icon: GraduationCap },
  Werk: { theme: "blue", icon: BriefcaseBusiness },
  Hobby: { theme: "sand", icon: Palette },
  Sport: { theme: "sage", icon: Dumbbell },
  Lezen: { theme: "peach", icon: BookOpen },
  "Vrienden en familie": { theme: "rose", icon: Users },
  "Huishoudelijke taken": { theme: "blue", icon: House },
  "Persoonlijke ontwikkeling": { theme: "sage", icon: Sprout },
  "Slaap of rust": { theme: "lavender", icon: Moon },
  Anders: { theme: "sand", icon: Flag },
};
const predefined = new Set<string>(goals);

const challengeIcons: Record<(typeof challengeCategories)[number]["id"], LucideIcon> = {
  notifications: Bell,
  appAccess: Settings,
  habit: Smartphone,
  sleep: Moon,
  morning: Sunrise,
  together: Users,
};

export function ChooseScreen() {
  const daySuffix = useDaySuffix();
  const [draft, setDraft] = useState(() => {
    const saved = getWellbeing();
    const selected = [...new Set(saved.goals ?? [])];
    const custom = [...new Set([...(saved.customGoals ?? []), ...selected])].filter((goal) => !predefined.has(goal));
    return { selected, custom };
  });
  const [editor, setEditor] = useState<{ previous?: string; title: string }>();
  const [customError, setCustomError] = useState("");
  const { save, feedback } = useSaveFeedback();

  function selectGoal(goal: string, selected: boolean) {
    setDraft((current) => ({
      ...current,
      selected: selected ? [...current.selected, goal] : current.selected.filter((item) => item !== goal),
    }));
  }

  function openEditor(goal?: string) {
    setCustomError("");
    setEditor({ previous: goal, title: goal ?? "" });
  }

  function saveCustom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor) return;
    const title = editor.title.trim();
    const { previous } = editor;
    if (!title) {
      setCustomError("Vul een naam in voor je doel.");
      return;
    }
    if ([...goals, ...draft.custom].some((goal) => goal !== previous && goal.toLocaleLowerCase("nl") === title.toLocaleLowerCase("nl"))) {
      setCustomError("Dit doel bestaat al.");
      return;
    }
    setDraft((current) => previous === undefined ? {
      selected: [...current.selected, title], custom: [...current.custom, title],
    } : {
      selected: current.selected.map((goal) => goal === previous ? title : goal),
      custom: current.custom.map((goal) => goal === previous ? title : goal),
    });
    setEditor(undefined);
  }

  return (
    <div className="choose-topics">
      <TopicCard title={changeHabitTitle} description={changeHabitDescription} icon={Target} theme="peach" variant="navigation" to={`${DAY_CHOOSE_PATH}${daySuffix}`} />
      <div className="topic-intro">
        <h2>Waar wil jij je aandacht aan besteden?</h2>
        <p>Persoonlijke doelen helpen je om gefocust te blijven op wat voor jou echt belangrijk is. Ze geven betekenis aan je uitdagingen en maken het makkelijker om deze te voltooien.</p>
      </div>
      <fieldset className="topic-grid choose-goals">
        <legend className="topic-sr-only">Persoonlijke doelen</legend>
        {goals.map((goal) => (
          <TopicCard key={goal} title={goal} {...goalThemes[goal]} variant="selectable" selected={draft.selected.includes(goal)} onSelect={(selected) => selectGoal(goal, selected)} />
        ))}
        {draft.custom.map((goal) => (
          <div className="custom-goal" key={goal}>
            <TopicCard title={goal} {...goalThemes.Anders} variant="selectable" selected={draft.selected.includes(goal)} onSelect={(selected) => selectGoal(goal, selected)} />
            <button type="button" className="custom-goal-edit" aria-label={`${goal} aanpassen`} onClick={() => openEditor(goal)}><Icon glyph={Pencil} size="button" /></button>
          </div>
        ))}
      </fieldset>
      {editor ? (
        <form className="work-panel fitphone-card custom-goal-form" onSubmit={saveCustom}>
          <label className="work-field">
            Naam van je doel
            <input autoFocus type="text" maxLength={90} value={editor.title} onChange={(event) => { setCustomError(""); setEditor({ ...editor, title: event.target.value }); }} aria-invalid={Boolean(customError)} aria-describedby={customError ? "custom-goal-error" : undefined} />
          </label>
          {customError && <p id="custom-goal-error" className="work-errors with-inline-icon" role="alert"><Icon glyph={CircleAlert} /><span>{customError}</span></p>}
          <div className="work-columns">
            <button type="button" className="onboarding-action onboarding-secondary" onClick={() => setEditor(undefined)}>Annuleren</button>
            <button type="submit" className="onboarding-action onboarding-primary">{editor.previous ? "Toepassen" : "Toevoegen"}</button>
          </div>
        </form>
      ) : (
        <button type="button" className="onboarding-action onboarding-secondary custom-goal-add" onClick={() => openEditor()}><Icon glyph={Plus} size="button" /> Eigen doel toevoegen</button>
      )}
      <div className="choose-save">
        {feedback}
        <button type="button" className="onboarding-action onboarding-primary" disabled={Boolean(editor)} onClick={() => save(
          () => saveWellbeing(() => ({ goals: draft.selected, customGoals: draft.custom })),
          "Je doelen zijn opgeslagen.",
        )}>Doelen opslaan{draft.selected.length ? ` (${draft.selected.length})` : ""}</button>
      </div>
    </div>
  );
}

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
  const { save, feedback } = useSaveFeedback();

  return (
    <>
      <p>Ga 24 uur aan de slag met een concrete uitdaging.</p>
      {Boolean(current.goals?.length) && <div className="work-panel fitphone-card"><h2>Jouw doelen</h2><p>{current.goals?.join(", ")}</p></div>}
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
  const [reflection, setReflection] = useState<Reflection>(() => data.reflections?.[today] ?? { learned: "", helped: "", next: "" });
  const { save, feedback } = useSaveFeedback();
  return (
    <form className="work-form" onSubmit={(event) => {
      event.preventDefault();
      save(() => saveWellbeing((current) => ({ reflections: { ...current.reflections, [today]: reflection } })), "Je reflectie is opgeslagen.");
    }}>
      <h2>Hoe blijf ik smartfit?</h2>
      {Boolean(data.goals?.length) && <div className="work-panel fitphone-card"><h3>Gekozen doelen</h3><p>{data.goals?.join(", ")}</p></div>}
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

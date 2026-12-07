import { useState, type FormEvent } from "react";
import { CHALLENGE_DETAIL_PATH, METHOD_PATH, NAME_PATH } from "../lib/navigation";
import { localDate } from "../lib/validation";
import { challengeCategories, getWellbeing, goals, saveWellbeing, type JournalEntry, type Reflection } from "../lib/wellbeing";
import { Icon, type IconName } from "./Icon";
import { TopicCard, type TopicTheme } from "./TopicCard";

function useSaveFeedback() {
  const [message, setMessage] = useState<{ text: string; error: boolean }>();
  function save(action: () => void, text: string) {
    try { action(); setMessage({ text, error: false }); }
    catch { setMessage({ text: "Opslaan is niet gelukt. Je invoer is behouden.", error: true }); }
  }
  return { save, feedback: message && <p className="work-feedback" role={message.error ? "alert" : "status"}>{message.text}</p> };
}

const goalThemes: Record<(typeof goals)[number], { theme: TopicTheme; icon: IconName }> = {
  Studie: { theme: "peach", icon: "graduation" },
  Werk: { theme: "blue", icon: "briefcase" },
  Hobby: { theme: "sand", icon: "palette" },
  Sport: { theme: "sage", icon: "dumbbell" },
  Lezen: { theme: "peach", icon: "book" },
  "Vrienden en familie": { theme: "rose", icon: "people" },
  "Huishoudelijke taken": { theme: "blue", icon: "home" },
  "Persoonlijke ontwikkeling": { theme: "sage", icon: "sprout" },
  "Slaap of rust": { theme: "lavender", icon: "moon" },
  Anders: { theme: "sand", icon: "flag" },
};
const predefined = new Set<string>(goals);

export function ChooseScreen() {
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
            <TopicCard title={goal} icon="flag" theme="sand" variant="selectable" selected={draft.selected.includes(goal)} onSelect={(selected) => selectGoal(goal, selected)} />
            <button type="button" className="custom-goal-edit" aria-label={`${goal} aanpassen`} onClick={() => openEditor(goal)}><Icon name="edit" size={17} /></button>
          </div>
        ))}
      </fieldset>
      {editor ? (
        <form className="work-panel fitphone-card custom-goal-form" onSubmit={saveCustom}>
          <label className="work-field">
            Naam van je doel
            <input autoFocus type="text" maxLength={90} value={editor.title} onChange={(event) => { setCustomError(""); setEditor({ ...editor, title: event.target.value }); }} aria-invalid={Boolean(customError)} aria-describedby={customError ? "custom-goal-error" : undefined} />
          </label>
          {customError && <p id="custom-goal-error" className="work-errors" role="alert">{customError}</p>}
          <div className="work-columns">
            <button type="button" className="onboarding-action onboarding-secondary" onClick={() => setEditor(undefined)}>Annuleren</button>
            <button type="submit" className="onboarding-action onboarding-primary">{editor.previous ? "Toepassen" : "Toevoegen"}</button>
          </div>
        </form>
      ) : (
        <button type="button" className="onboarding-action onboarding-secondary custom-goal-add" onClick={() => openEditor()}><Icon name="plus" size={21} /> Eigen doel toevoegen</button>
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

export function ChallengeScreen({ suffix }: { suffix: string }) {
  const [active, setActive] = useState(() => getWellbeing().challenge);
  const { save, feedback } = useSaveFeedback();
  return (
    <>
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
        ) : <p>Je hebt nog geen challenge gekozen.</p>}
        {feedback}
      </section>
      <section className="feature-list">
        <h2>Challenges per categorie</h2>
        {challengeCategories.map(({ title }, index) => {
          const params = new URLSearchParams(suffix.slice(1));
          params.set("categorie", String(index));
          return <a key={title} className="fitphone-card fitphone-step" href={`${CHALLENGE_DETAIL_PATH}?${params}`}>
            <Icon name="flag" /><strong>{title}</strong><Icon name="arrow" size={17} />
          </a>;
        })}
      </section>
    </>
  );
}

export function ChallengeDetail({ suffix }: { suffix: string }) {
  const index = Number(new URLSearchParams(window.location.search).get("categorie") ?? "NaN");
  const challenge = challengeCategories[index] ?? challengeCategories[2];
  const current = getWellbeing();
  const { save, feedback } = useSaveFeedback();

  return (
    <>
      <p>Ga 24 uur aan de slag met een concrete uitdaging.</p>
      {Boolean(current.goals?.length) && <div className="work-panel fitphone-card"><h2>Jouw doelen</h2><p>{current.goals?.join(", ")}</p></div>}
      <div className="work-panel fitphone-card"><h2>Challenge</h2><p>{challenge.action}</p><p>Duur: 24 uur</p></div>
      {current.challenge && <p>Een nieuwe challenge vervangt je huidige challenge.</p>}
      {feedback}
      <button type="button" className="onboarding-action onboarding-primary" onClick={() => save(() => {
        saveWellbeing(() => ({ challenge: { action: challenge.action, endsAt: Date.now() + 24 * 60 * 60 * 1000 } }));
        window.location.assign(`/challenge${suffix}`);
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
const moods = ["😞", "🙁", "😐", "🙂", "😀"];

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
            <div className={field === "mood" ? "rating-grid rating-mood" : "rating-grid"}>
              {Array.from({ length: field === "mood" ? moods.length : 10 }, (_, index) => index + 1).map((value) => (
                <label key={value}>
                  <input type="radio" name={field} value={value} checked={entry[field] === value} onChange={() => setEntry({ ...entry, [field]: value })} aria-label={`${value} van ${field === "mood" ? 5 : 10}`} />
                  <span aria-hidden="true">{field === "mood" ? moods[value - 1] : value}</span>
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
      <details className="work-panel fitphone-card"><summary>Privacy</summary><p>Je naam, metingen en andere Fitphone-gegevens worden lokaal in deze browser opgeslagen.</p></details>
      <details className="work-panel fitphone-card"><summary>Hulp</summary><p>Bekijk de uitleg van de vier Fitphone-stappen.</p><a href={METHOD_PATH}>Hoe werkt het?</a></details>
      <details className="work-panel fitphone-card"><summary>Over Fitphone</summary><p>Fitphone helpt je om bewuster met je smartphone om te gaan.</p></details>
      <a className="onboarding-action onboarding-secondary" href={NAME_PATH}>Naam aanpassen</a>
    </div>
  );
}

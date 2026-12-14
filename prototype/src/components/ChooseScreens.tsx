import { ArrowRight, Check, Clock, Plus, Target } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { Link, Navigate, Outlet, useLocation, useNavigate, useOutletContext, useParams } from "react-router";
import { CHALLENGE_PATH, CHOOSE_PATH, DAY_CHOOSE_PATH, chooseGoalPath, newChallengePath } from "../lib/navigation";
import {
  getGoalActivity, goalStatement, goalThemes, hasGoalAnswer,
  type GoalActivity, type GoalAnswers, type GoalQuestion, type GoalTheme,
} from "../lib/personal-goals";
import { getLegacyGoals, getWellbeing, removeLegacyGoal, removePersonalGoal, savePersonalGoal } from "../lib/wellbeing";
import { useDaySuffix } from "./DayHabitControls";
import { changeHabitTitle } from "./DayChallengeScreens";
import { Icon } from "./Icon";
import { WorkPage } from "./Onboarding";
import { TopicCard } from "./TopicCard";

type ChooseContext = {
  drafts: Record<string, GoalAnswers>;
  setDraft: (id: string, answers?: GoalAnswers) => void;
  notice: string;
  setNotice: (notice: string) => void;
};

const themePath = (categoryId: string) => `${CHOOSE_PATH}/themas/${categoryId}`;
const activityPath = (categoryId: string, activityId: string) => `${themePath(categoryId)}/${activityId}`;
const storageError = "Opslaan is niet gelukt. Probeer het opnieuw.";

export function ChooseFlow() {
  const [drafts, setDrafts] = useState<ChooseContext["drafts"]>({});
  const [notice, setNotice] = useState("");

  function setDraft(id: string, answers?: GoalAnswers) {
    setDrafts((current) => {
      if (answers) return { ...current, [id]: answers };
      const next = { ...current };
      delete next[id];
      return next;
    });
  }

  return <Outlet context={{ drafts, setDraft, notice, setNotice } satisfies ChooseContext} />;
}

function useChooseBack(to: string, label: string, alternative?: { to: string; label: string }) {
  const navigate = useNavigate();
  const { state } = useLocation();
  const from = state?.chooseBack;
  if (alternative && from === alternative.to) return { onClick: () => navigate(-1), label: alternative.label };
  return from === to ? { onClick: () => navigate(-1), label } : { to, label };
}

export function ChooseOverview() {
  const suffix = useDaySuffix();
  const overview = `${CHOOSE_PATH}${suffix}`;
  const { notice, setNotice } = useOutletContext<ChooseContext>();
  const introHeading = useRef<HTMLHeadingElement>(null);
  const savedHeading = useRef<HTMLHeadingElement>(null);
  const catalogueHeading = useRef<HTMLHeadingElement>(null);
  const [error, setError] = useState(false);
  const [data, setData] = useState(getWellbeing);
  const savedGoals = data.personalGoals ?? [];
  const legacyGoals = getLegacyGoals(data);
  const hasGoals = savedGoals.length + legacyGoals.length > 0;

  function deleteLegacy(label: string) {
    if (!window.confirm("Wil je dit doel verwijderen?")) return;
    try {
      const updated = removeLegacyGoal(label);
      setData(updated);
      setError(false);
      setNotice("Je doel is verwijderd.");
      const heading = updated.personalGoals?.length || getLegacyGoals(updated).length ? savedHeading : introHeading;
      heading.current?.focus();
    } catch {
      setError(true);
    }
  }

  return (
    <WorkPage title="Choose" focusTitle>
      <div className="choose-content">
        <div className="topic-intro">
          <h2 ref={introHeading} tabIndex={-1}>Waar wil jij je aandacht op richten?</h2>
          <p>Kies wat voor jou belangrijk is en maak hier een persoonlijk doel van.</p>
        </div>
        {error && <p role="alert" className="work-feedback">{storageError}</p>}
        {notice && <p role="status" className="choose-notice with-inline-icon"><Icon glyph={Check} /><span>{notice}</span></p>}
        {hasGoals && (
          <section className="choose-section" aria-labelledby="choose-saved-heading">
            <div className="topic-intro">
              <h2 id="choose-saved-heading" ref={savedHeading} tabIndex={-1}>Mijn doelen</h2>
              <p>Hier wil jij meer aandacht aan besteden.</p>
            </div>
            <ul className="choose-list">
              {savedGoals.map((goal) => {
                const entry = getGoalActivity(goal.categoryId, goal.activityId);
                return (
                  <li key={goal.id}>
                    <TopicCard
                      title={entry?.activity.label ?? "Opgeslagen doel"}
                      description={entry ? goalStatement(entry.activity, goal.answers) ?? undefined : undefined}
                      icon={entry?.activity.icon ?? Target}
                      theme={entry?.theme.theme ?? "sand"}
                      decoration="none" layout="row" variant="navigation"
                      to={`${chooseGoalPath(goal.id)}${suffix}`} state={{ chooseBack: overview }}
                    />
                  </li>
                );
              })}
              {legacyGoals.map((label) => (
                <li className="choose-legacy fitphone-card" key={`legacy:${label}`}>
                  <strong>{label}</strong>
                  <button type="button" className="work-text-button" aria-label={`Doel verwijderen: ${label}`} onClick={() => deleteLegacy(label)}>Doel verwijderen</button>
                </li>
              ))}
            </ul>
            <div className="choose-actions">
              <Link className="onboarding-action onboarding-primary fitphone-cta" to={`${CHALLENGE_PATH}${suffix}`}>
                Verder naar Challenge <Icon glyph={ArrowRight} size="button" />
              </Link>
              <button type="button" className="onboarding-action onboarding-secondary fitphone-cta" onClick={() => catalogueHeading.current?.focus()}>
                <Icon glyph={Plus} size="button" /> Nog een doel kiezen
              </button>
            </div>
          </section>
        )}
        <div className="choose-habit">
          <TopicCard title={changeHabitTitle} icon={Clock} theme="peach" decoration="none" layout="row" variant="navigation" to={`${DAY_CHOOSE_PATH}${suffix}`} />
        </div>
        <section className="choose-section" aria-labelledby="choose-catalogue-heading">
          <h2 className={hasGoals ? undefined : "topic-sr-only"} tabIndex={-1} id="choose-catalogue-heading" ref={catalogueHeading}>
            {hasGoals ? "Ontdek meer doelen" : "Thema’s"}
          </h2>
          <ul className="choose-list choose-themes">
            {goalThemes.map((theme) => (
              <li key={theme.id}>
                <TopicCard title={theme.label} icon={theme.icon} theme={theme.theme} decoration="none" layout="row" variant="navigation"
                  to={`${themePath(theme.id)}${suffix}`} state={{ chooseBack: overview }} />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </WorkPage>
  );
}

export function ChooseThemeScreen() {
  const { categoryId } = useParams();
  const suffix = useDaySuffix();
  const overview = `${CHOOSE_PATH}${suffix}`;
  const back = useChooseBack(overview, "Terug naar Choose");
  const theme = goalThemes.find(({ id }) => id === categoryId);
  if (!theme) return <Navigate to={overview} replace />;

  const saved = getWellbeing().personalGoals ?? [];
  const from = `${themePath(theme.id)}${suffix}`;
  return (
    <WorkPage title={theme.label} back={back} focusTitle>
      <div className="choose-content">
        <div className="choose-identity" data-topic-theme={theme.theme}>
          <span className="topic-symbol"><Icon glyph={theme.icon} size="category" /></span>
          <p>{theme.description}</p>
        </div>
        <section className="choose-section choose-divided" aria-labelledby="choose-activities-heading">
          <h2 id="choose-activities-heading">Wat zou je vaker willen doen?</h2>
          <ul className="topic-grid choose-activities">
            {theme.activities.map((activity) => {
              const goal = saved.find((goal) => goal.categoryId === theme.id && goal.activityId === activity.id);
              const to = goal ? chooseGoalPath(goal.id) : activityPath(theme.id, activity.id);
              return (
                <li key={activity.id}>
                  <TopicCard title={activity.label} icon={activity.icon} theme={theme.theme} decoration="none" layout="row"
                    variant="navigation" to={`${to}${suffix}`} state={{ chooseBack: from }} />
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </WorkPage>
  );
}

function GoalOptions({ question, options, value, onChange, detailed = false }: {
  question: GoalQuestion;
  options: readonly number[];
  value?: number;
  onChange: (value: number) => void;
  detailed?: boolean;
}) {
  return (
    <fieldset className={`work-fieldset choose-options${detailed ? " choose-options-detailed" : ""}`}>
      <legend>{question.prompt}</legend>
      {options.map((option) => (
        <label key={option}>
          <input type="radio" name={question.id} value={option} checked={value === option} required={question.required} onChange={() => onChange(option)} />
          <span>{question.label(option)}</span>
        </label>
      ))}
    </fieldset>
  );
}

function GoalQuestionScreen({ question, value, configPath, onSave }: {
  question: GoalQuestion;
  value?: number;
  configPath: string;
  onSave: (value: number) => void;
}) {
  const back = useChooseBack(configPath, "Terug naar je doel");
  const navigate = useNavigate();
  const [selection, setSelection] = useState(value);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (selection === undefined || !question.options.includes(selection)) return;
    onSave(selection);
    if (back.onClick) back.onClick();
    else navigate(configPath, { replace: true });
  }

  return (
    <WorkPage title={question.title} back={back} focusTitle>
      <form className="choose-content choose-question" onSubmit={submit}>
        <GoalOptions detailed question={question} options={question.options} value={selection} onChange={setSelection} />
        <button className="onboarding-action onboarding-primary fitphone-cta" disabled={selection === undefined}>Opslaan</button>
      </form>
    </WorkPage>
  );
}

function GoalConfiguration({ theme, activity, answers, savedId, basePath, back, onAnswer, onSave, onRemove }: {
  theme: GoalTheme;
  activity: GoalActivity;
  answers: GoalAnswers;
  savedId?: string;
  basePath: string;
  back: ReturnType<typeof useChooseBack>;
  onAnswer: (id: GoalQuestion["id"], value: number) => void;
  onSave: () => void;
  onRemove: () => void;
}) {
  const suffix = useDaySuffix();
  const [error, setError] = useState(false);
  const preview = goalStatement(activity, answers, true);
  const required = activity.questions.filter(({ required }) => required);
  const completed = required.filter((question) => hasGoalAnswer(question, answers)).length;
  const canSave = completed === required.length;

  function persist(action: () => void) {
    try { action(); } catch { setError(true); }
  }

  return (
    <WorkPage title={activity.label} back={back} focusTitle>
      <form className="choose-content choose-configuration" onSubmit={(event) => {
        event.preventDefault();
        if (canSave) persist(onSave);
      }}>
        <div className="choose-identity" data-topic-theme={theme.theme}>
          <span className="topic-symbol"><Icon glyph={activity.icon} size="category" /></span>
          <div>
            <p>{theme.label}</p>
            {required.length > 0 && <p className="choose-progress">{completed} van {required.length} beantwoord</p>}
          </div>
        </div>
        {activity.questions.map((question) => {
          const value = answers[question.id];
          const options = question.options.filter((option) => question.suggested.includes(option) || value === option);
          return (
            <div className="choose-divided choose-question" key={question.id}>
              <GoalOptions question={question} options={options} value={value} onChange={(option) => onAnswer(question.id, option)} />
              <Link className="work-text-button" to={`${basePath}/${question.slug}${suffix}`} state={{ chooseBack: `${basePath}${suffix}` }}>
                {question.action}
              </Link>
            </div>
          );
        })}
        <section className="choose-preview fitphone-card" aria-labelledby="choose-preview-heading">
          <Icon glyph={Target} size="category" />
          <div>
            <h2 id="choose-preview-heading">Jouw doel</h2>
            <p aria-live="polite">{preview ?? "Beantwoord de vragen om je doel te zien."}</p>
          </div>
        </section>
        {error && <p role="alert" className="work-feedback">{storageError}</p>}
        <button className="onboarding-action onboarding-primary fitphone-cta" disabled={!canSave}>Doel opslaan</button>
        {savedId && <>
          <Link className="onboarding-action onboarding-secondary fitphone-cta" to={newChallengePath(suffix, { goalId: savedId })}>
            Kies een challenge bij dit doel
          </Link>
          <button type="button" className="work-text-button" onClick={() => {
            if (window.confirm("Wil je dit doel verwijderen?")) persist(onRemove);
          }}>Doel verwijderen</button>
        </>}
      </form>
    </WorkPage>
  );
}

export function ChooseActivityScreen() {
  const { categoryId, activityId, goalId, questionId } = useParams();
  const suffix = useDaySuffix();
  const navigate = useNavigate();
  const { drafts, setDraft, setNotice } = useOutletContext<ChooseContext>();
  const overview = `${CHOOSE_PATH}${suffix}`;
  const saved = getWellbeing().personalGoals?.find((goal) => goalId
    ? goal.id === goalId
    : goal.categoryId === categoryId && goal.activityId === activityId);
  const entry = getGoalActivity(saved?.categoryId ?? categoryId ?? "", saved?.activityId ?? activityId ?? "");
  const themeUrl = entry ? `${themePath(entry.theme.id)}${suffix}` : overview;
  const back = useChooseBack(goalId ? overview : themeUrl, goalId ? "Terug naar doelen" : "Terug naar thema",
    goalId && entry ? { to: themeUrl, label: "Terug naar thema" } : undefined);
  const [error, setError] = useState(false);

  function finish(message: string, draftId?: string) {
    if (draftId) setDraft(draftId);
    setNotice(message);
    navigate(overview, { replace: true });
  }

  if (!entry) {
    if (!saved) return <Navigate to={overview} replace />;
    return (
      <WorkPage title="Opgeslagen doel" back={back} focusTitle>
        <p>Deze activiteit is niet meer beschikbaar in de lijst.</p>
        {error && <p role="alert" className="work-feedback">{storageError}</p>}
        <button type="button" className="work-text-button" onClick={() => {
          if (!window.confirm("Wil je dit doel verwijderen?")) return;
          try {
            removePersonalGoal(saved.id);
            finish("Je doel is verwijderd.");
          } catch { setError(true); }
        }}>Doel verwijderen</button>
      </WorkPage>
    );
  }

  const { theme, activity } = entry;
  const basePath = goalId ? chooseGoalPath(goalId) : activityPath(theme.id, activity.id);
  const draftId = saved ? `saved:${saved.id}` : `new:${basePath}`;
  const answers = drafts[draftId] ?? saved?.answers ?? {};
  const question = activity.questions.find(({ slug }) => slug === questionId);

  function updateAnswer(id: GoalQuestion["id"], value: number) {
    setDraft(draftId, { ...answers, [id]: value });
  }

  if (questionId) {
    if (!question) return <Navigate to={`${basePath}${suffix}`} replace />;
    return <GoalQuestionScreen key={`${draftId}:${question.id}`} question={question} configPath={`${basePath}${suffix}`}
      value={answers[question.id]} onSave={(value) => updateAnswer(question.id, value)} />;
  }

  return (
    <GoalConfiguration key={draftId} theme={theme} activity={activity} answers={answers} savedId={saved?.id} basePath={basePath}
      back={back} onAnswer={updateAnswer} onSave={() => {
        savePersonalGoal(theme.id, activity.id, answers, saved?.id);
        finish("Je doel is opgeslagen.", draftId);
      }} onRemove={() => {
        if (!saved) return;
        removePersonalGoal(saved.id);
        finish("Je doel is verwijderd.", draftId);
      }} />
  );
}

import { ChevronDown, ChevronRight, CircleHelp, Clock, Info, Plus, X } from "lucide-react";
import { useRef, useState, type SubmitEvent } from "react";
import { Link, Navigate, Outlet, useNavigate, useOutletContext, useSearchParams } from "react-router";
import { appNameKey, CHECK_DRAFT_KEY, checkPeriod, hasCheckReflection, isCheckDraft, MAX_APP_NAME, MAX_CHECK_APPS, reflectionQuestions, toCheckMeasurement, validateCheckBehavior, type CheckDraft } from "../lib/check";
import { isAssessmentComplete } from "../lib/day-habits";
import { CHECK_HABITS_PATH, CHECK_PATH, CHECK_REFLECTION_PATH, DAY_INTRO_PATH, ENTRY_PATH, getCheckClockSuffix, getStepsSuffix } from "../lib/navigation";
import { loadMeasurements, saveMeasurement } from "../lib/storage";
import type { Measurement, Platform } from "../lib/types";
import { localDate } from "../lib/validation";
import { getWellbeing } from "../lib/wellbeing";
import { CheckPeriodSwitch } from "./CheckScreens";
import { CheckStepProgress } from "./CheckStepProgress";
import { Icon } from "./Icon";
import { WorkPage } from "./Onboarding";
import { ReflectionSlider } from "./ReflectionSlider";

const suggestedApps = ["WhatsApp", "Instagram", "TikTok", "YouTube", "Snapchat", "Spotify", "Facebook", "Chrome", "Safari", "Signal", "Telegram", "Netflix", "Reddit", "Discord", "LinkedIn"];

function emptyDraft(platform: Platform, topApps: string[]): CheckDraft {
  return { date: localDate(), platform, period: "daily", hours: "", minutes: "", pickups: "", notifications: "", topApps, reflection: {} };
}

function readRecords() {
  try { return loadMeasurements(); } catch { return []; }
}

function rememberDraft(draft: CheckDraft) {
  try { sessionStorage.setItem(CHECK_DRAFT_KEY, JSON.stringify(draft)); } catch { /* Keep the active draft in memory. */ }
}

function initialDraft(params: URLSearchParams, records: Measurement[]): CheckDraft {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(CHECK_DRAFT_KEY) ?? "null");
    if (isCheckDraft(saved)) return saved;
  } catch { /* Continue with a new draft when session storage is unavailable. */ }

  const previous = records.reduce<Measurement | undefined>((latest, record) =>
    (record.completedAt ?? 0) > (latest?.completedAt ?? 0) ? record : latest, undefined) ?? records[0];
  const platformParam = params.get("toestel");
  const platform = platformParam === "android" || platformParam === "ios" ? platformParam : previous?.platform ?? "ios";
  const apps = previous?.topApps ?? (previous?.apps ?? []).slice().sort((a, b) => b.durationMinutes - a.durationMinutes)
    .slice(0, MAX_CHECK_APPS).map(({ name }) => name.trim());
  return emptyDraft(platform, apps);
}

type CheckFlowContext = {
  draft: CheckDraft;
  records: Measurement[];
  update: (patch: Partial<CheckDraft>) => void;
  clear: () => void;
};

export function CheckFlow() {
  const [params] = useSearchParams();
  const [records] = useState(readRecords);
  const [draft, setDraft] = useState(() => initialDraft(params, records));

  function update(patch: Partial<CheckDraft>) {
    const next = { ...draft, ...patch };
    setDraft(next);
    rememberDraft(next);
  }

  function clear() {
    setDraft(emptyDraft(draft.platform, draft.topApps));
    try { sessionStorage.removeItem(CHECK_DRAFT_KEY); } catch { /* The completed measurement is already saved. */ }
  }

  return <Outlet context={{ draft, records, update, clear } satisfies CheckFlowContext} />;
}

export function CheckBehavior() {
  const { draft, records, update } = useOutletContext<CheckFlowContext>();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [showErrors, setShowErrors] = useState(false);
  const suffix = getStepsSuffix(params);
  const weekly = draft.period === "weekly";
  const errors = showErrors ? validateCheckBehavior(draft) : [];

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (validateCheckBehavior(draft).length) {
      setShowErrors(true);
      return;
    }
    rememberDraft(draft);
    navigate(`${CHECK_HABITS_PATH}${suffix}`);
  }

  return (
    <WorkPage title="Jouw schermgebruik" beforeTitle={<CheckStepProgress step={1} />} back={{ to: `${CHECK_PATH}${suffix}`, label: "Terug naar Check" }}>
      <form className="work-form check-form" noValidate onSubmit={submit}>
        <CheckPeriodSwitch period={draft.period} onChange={(period) => update({ period })} />
        <div className="work-columns check-setup">
          <label className="work-field">
            {weekly ? "Laatste dag van de week" : "Datum"}
            <input type="date" max={localDate()} value={draft.date} onChange={(event) => update({ date: event.target.value })} />
          </label>
          <label className="work-field">
            Toestel
            <select value={draft.platform} onChange={(event) => update({ platform: event.target.value as Platform })}>
              <option value="ios">iPhone</option><option value="android">Android</option>
            </select>
          </label>
        </div>
        <details className="fitphone-card work-panel check-help">
          <summary><Icon glyph={CircleHelp} /><span>Waar vind ik deze gegevens?</span><Icon glyph={ChevronDown} /></summary>
          <p>{draft.platform === "ios" ? "Open op je iPhone Instellingen → Schermtijd. Open je app- en websiteactiviteit om je schermtijd, pick-ups en meldingen te zien."
            : "Open op Android Instellingen → Digitaal welzijn en ouderlijk toezicht. Tik op het overzicht om je schermtijd, ontgrendelingen en meldingen te zien."}</p>
        </details>
        <fieldset className="work-fieldset check-usage">
          <legend><span className="with-inline-icon"><Icon glyph={Clock} /> Schermtijd{weekly ? " per dag" : ""}</span></legend>
          {weekly && <p className="check-average" id="check-week-average">Vul voor deze week het gemiddelde per dag in.</p>}
          <div className="work-columns" aria-describedby={weekly ? "check-week-average" : undefined}>
            <label className="work-field">Uren<input inputMode="numeric" value={draft.hours} onChange={(event) => update({ hours: event.target.value })} /></label>
            <label className="work-field">Minuten<input inputMode="numeric" value={draft.minutes} onChange={(event) => update({ minutes: event.target.value })} /></label>
          </div>
        </fieldset>
        <div className="work-columns">
          <label className="work-field">
            Meldingen{weekly ? " per dag" : ""}
            <input inputMode={weekly ? "decimal" : "numeric"} value={draft.notifications} onChange={(event) => update({ notifications: event.target.value })} />
          </label>
          <label className="work-field">
            {draft.platform === "ios" ? "Pick-ups" : "Ontgrendelingen"}{weekly ? " per dag" : ""}
            <input inputMode={weekly ? "decimal" : "numeric"} value={draft.pickups} onChange={(event) => update({ pickups: event.target.value })} />
          </label>
        </div>
        <CheckApps selected={draft.topApps} onChange={(topApps) => update({ topApps })} />
        {records.some((record) => record.date === draft.date && record.platform === draft.platform && checkPeriod(record) === draft.period) && (
          <p className="with-inline-icon" role="status"><Icon glyph={Info} /><span>Afronden vervangt de bestaande meting voor deze datum, dit toestel en deze periode.</span></p>
        )}
        {errors.length > 0 && <ul className="work-errors" role="alert">{errors.map((error) => <li key={error}>{error}</li>)}</ul>}
        <button className="onboarding-action onboarding-primary" type="submit">Verder naar gewoontes</button>
      </form>
    </WorkPage>
  );
}

function CheckApps({ selected, onChange }: { selected: string[]; onChange: (apps: string[]) => void }) {
  const [query, setQuery] = useState("");
  const search = useRef<HTMLInputElement>(null);
  const queryKey = appNameKey(query);
  const selectedKeys = selected.map(appNameKey);
  const exactMatch = suggestedApps.find((name) => appNameKey(name) === queryKey);
  const canAdd = Boolean(queryKey) && !selectedKeys.includes(queryKey);
  const atLimit = selected.length >= MAX_CHECK_APPS;
  const suggestions = suggestedApps.filter((name) => {
    const key = appNameKey(name);
    return key.includes(queryKey) && !selectedKeys.includes(key);
  }).slice(0, 6);

  function add(name: string) {
    onChange([...selected, name]);
    setQuery("");
  }

  return (
    <fieldset className="work-fieldset check-apps">
      <legend>Meest gebruikte apps</legend>
      <p className="check-average" id="check-app-limit" aria-live="polite">{selected.length} van {MAX_CHECK_APPS} apps gekozen</p>
      {selected.length > 0 && (
        <ul className="check-chips" aria-label="Gekozen apps">
          {selected.map((name) => (
            <li key={name}>
              <button type="button" className="check-chip check-chip-selected" aria-label={`Verwijder ${name}`} onClick={(event) => {
                onChange(selected.filter((app) => app !== name));
                if (event.detail === 0) search.current?.focus();
              }}>
                {name}<Icon glyph={X} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <label className="work-field">
        Zoek een app
        <input ref={search} type="search" value={query} maxLength={MAX_APP_NAME} aria-describedby="check-app-limit" onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => {
          if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
          event.preventDefault();
          if (!atLimit && canAdd) add(exactMatch ?? query.trim());
        }} />
      </label>
      {(suggestions.length > 0 || (canAdd && !exactMatch)) && (
        <ul className="check-chips" aria-label="Appsuggesties">
          {suggestions.map((name) => (
            <li key={name}><button type="button" className="check-chip" disabled={atLimit} onClick={(event) => {
              add(name);
              if (event.detail === 0) search.current?.focus();
            }}><Icon glyph={Plus} />{name}</button></li>
          ))}
          {canAdd && !exactMatch && (
            <li><button type="button" className="check-chip" disabled={atLimit} onClick={(event) => {
              add(query.trim());
              if (event.detail === 0) search.current?.focus();
            }}><Icon glyph={Plus} />Voeg ‘{query.trim()}’ toe</button></li>
          )}
        </ul>
      )}
    </fieldset>
  );
}

export function CheckHabits() {
  const { draft } = useOutletContext<CheckFlowContext>();
  const [params] = useSearchParams();
  const suffix = getStepsSuffix(params);
  const complete = isAssessmentComplete(getWellbeing().dayHabits?.assessment);
  if (validateCheckBehavior(draft).length) return <Navigate to={`${ENTRY_PATH}${suffix}`} replace />;

  return (
    <WorkPage title="Jouw gewoontes" beforeTitle={<CheckStepProgress step={2} />} back={{ to: `${ENTRY_PATH}${suffix}`, label: "Terug naar gedrag" }}>
      <Link className="fitphone-card fitphone-step" to={`${DAY_INTRO_PATH}${getCheckClockSuffix(params)}`}>
        <span className="onboarding-step-icon"><Icon glyph={Clock} size="navigation" /></span>
        <div><strong>24 uur challenge</strong><p>{complete ? "Bekijk of pas je antwoorden aan." : "Ontdek je dagelijkse telefoongewoontes."}</p></div>
        <Icon glyph={ChevronRight} />
      </Link>
      {complete ? (
        <Link className="onboarding-action onboarding-primary" to={`${CHECK_REFLECTION_PATH}${suffix}`}>Verder naar reflectie</Link>
      ) : (
        <div className="check-next">
          <p id="check-clock-needed">Rond de 24 uur challenge af om verder te gaan.</p>
          <button type="button" className="onboarding-action onboarding-primary" aria-describedby="check-clock-needed" disabled>Verder naar reflectie</button>
        </div>
      )}
    </WorkPage>
  );
}

export function CheckReflect() {
  const { draft, update, clear } = useOutletContext<CheckFlowContext>();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const suffix = getStepsSuffix(params);
  if (validateCheckBehavior(draft).length) return <Navigate to={`${ENTRY_PATH}${suffix}`} replace />;
  if (!isAssessmentComplete(getWellbeing().dayHabits?.assessment)) return <Navigate to={`${CHECK_HABITS_PATH}${suffix}`} replace />;

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hasCheckReflection(draft.reflection)) {
      setError("Beantwoord alle drie de vragen om je Check af te ronden.");
      return;
    }
    try {
      saveMeasurement(toCheckMeasurement(draft, draft.reflection));
    } catch (problem) {
      setError(problem instanceof Error && problem.name === "Error" ? problem.message : "Opslaan is niet gelukt. Je invoer is behouden.");
      return;
    }
    clear();
    const overviewParams = new URLSearchParams(suffix);
    overviewParams.set("datum", draft.date);
    overviewParams.set("toestel", draft.platform);
    if (draft.period === "weekly") overviewParams.set("periode", "week");
    navigate(`${CHECK_PATH}?${overviewParams}`, { replace: true, state: { checkCompleted: true } });
  }

  return (
    <WorkPage title="Jouw reflectie" beforeTitle={<CheckStepProgress step={3} />} back={{ to: `${CHECK_HABITS_PATH}${suffix}`, label: "Terug naar gewoontes" }}>
      <form className="work-form check-form" onSubmit={submit}>
        {reflectionQuestions.map(({ key, ...labels }) => (
          <ReflectionSlider key={key} {...labels} value={draft.reflection[key]} onChange={(value) => {
            setError("");
            update({ reflection: { ...draft.reflection, [key]: value } });
          }} />
        ))}
        {error && <p className="work-errors" role="alert">{error}</p>}
        <button type="submit" className="onboarding-action onboarding-primary">Check afronden</button>
      </form>
    </WorkPage>
  );
}

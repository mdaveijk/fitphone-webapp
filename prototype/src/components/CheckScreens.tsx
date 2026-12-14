import { ChevronRight, CircleHelp, Clock, Info, LayoutGrid, Plus, Smartphone } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { CHECK_PATH, DAY_INTRO_PATH, ENTRY_PATH, getStepsSuffix } from "../lib/navigation";
import { loadMeasurements, saveMeasurement } from "../lib/storage";
import type { Measurement, MeasurementDraft, PickupMetric, Platform } from "../lib/types";
import { localDate, toMeasurement, validateDraft } from "../lib/validation";
import { Icon } from "./Icon";
import { formatDuration } from "./Overview";

const dateLabel = new Intl.DateTimeFormat("nl-NL", { dateStyle: "long", timeZone: "UTC" });
const countLabels = {
  pickups: "Pickups",
  unlocks: "Ontgrendelingen",
  activations: "Activeringen",
};

export function CheckScreen() {
  const [records] = useState(() => {
    try { return loadMeasurements(); } catch { return null; }
  });
  const [params] = useSearchParams();
  const [selection, setSelection] = useState(`${params.get("datum") ?? ""}/${params.get("toestel") ?? ""}`);
  const [week, setWeek] = useState(false);
  const selected = records?.find((record) => `${record.date}/${record.platform}` === selection) ?? records?.[0];
  const url = new URLSearchParams(getStepsSuffix(params));
  if (selected) {
    url.set("toestel", selected.platform);
  }
  const entryHref = `${ENTRY_PATH}${url.size ? `?${url}` : ""}`;

  return (
    <>
      <Link className="fitphone-card fitphone-step day-check-link" to={`${DAY_INTRO_PATH}${getStepsSuffix(params)}`}>
        <span className="onboarding-step-icon"><Icon glyph={Clock} size="navigation" /></span>
        <div><strong>24 uur challenge</strong><p>Ontdek je dagelijkse telefoongewoontes.</p></div>
        <Icon glyph={ChevronRight} />
      </Link>
      {selected && records ? (
        <>
          <label className="work-field">
            Meetdatum
            <select value={`${selected.date}/${selected.platform}`} onChange={(event) => setSelection(event.target.value)}>
              {records.map(({ date, platform }) => (
                <option key={`${date}/${platform}`} value={`${date}/${platform}`}>
                  {dateLabel.format(new Date(date))} · {platform === "ios" ? "iPhone" : "Android"}
                </option>
              ))}
            </select>
          </label>
          <div className="period-switch" role="group" aria-label="Periode">
            <button type="button" aria-pressed={!week} onClick={() => setWeek(false)}>Dag</button>
            <button type="button" aria-pressed={week} onClick={() => setWeek(true)}>Week</button>
          </div>
          {week ? <CheckWeek selected={selected} records={records} /> : <CheckDay selected={selected} />}
        </>
      ) : (
        <div className="fitphone-card work-panel">
          <h2>{records ? "Nog geen metingen" : "Je metingen konden niet worden geladen"}</h2>
          {records && <p>Vul je schermtijd, telefoontelling of appgebruik in om te zien hoe je je telefoon gebruikt.</p>}
        </div>
      )}
      <Link className="onboarding-action onboarding-primary" to={entryHref}>Gegevens invullen</Link>
    </>
  );
}

function CheckDay({ selected }: { selected: Measurement }) {
  const apps = [...selected.apps].sort((a, b) => b.durationMinutes - a.durationMinutes);
  return (
    <>
      <div className="work-columns">
        <div className="work-panel fitphone-card">
          <p className="with-inline-icon"><Icon glyph={Clock} /> <span>Schermtijd</span></p>
          <strong>{formatDuration(selected.screenTimeMinutes)}</strong>
        </div>
        <div className="work-panel fitphone-card">
          <p className="with-inline-icon"><Icon glyph={Smartphone} /> <span>{selected.pickupMetric ? countLabels[selected.pickupMetric] : "Telefoontelling"}</span></p>
          <strong>{selected.pickups ?? "Onbekend"}</strong>
        </div>
      </div>
      {apps.length > 0 && (
        <section className="work-panel fitphone-card">
          <h2 className="with-inline-icon"><Icon glyph={LayoutGrid} /> Meest gebruikte apps</h2>
          <ul className="data-list">
            {apps.map((app) => <li key={app.name}><span>{app.name}</span><strong>{formatDuration(app.durationMinutes)}</strong></li>)}
          </ul>
        </section>
      )}
    </>
  );
}

function CheckWeek({ selected, records }: { selected: Measurement; records: Measurement[] }) {
  const end = new Date(selected.date);
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(end);
    date.setUTCDate(end.getUTCDate() - 6 + index);
    return date.toISOString().slice(0, 10);
  });
  const daily = new Map(records.filter((record) => record.platform === selected.platform).map((record) => [record.date, record]));
  const maximum = Math.max(1, ...days.map((date) => daily.get(date)?.screenTimeMinutes ?? 0));
  const dayLabel = new Intl.DateTimeFormat("nl-NL", { weekday: "short", day: "numeric", timeZone: "UTC" });
  return (
    <section className="fitphone-card work-panel">
      <h2 className="with-inline-icon"><Icon glyph={Clock} /> Je schermtijd per dag</h2>
      <ul className="data-list week-list">
        {days.map((date) => {
          const record = daily.get(date);
          const minutes = record?.screenTimeMinutes ?? null;
          return (
            <li key={date}>
              <time dateTime={date}>{dayLabel.format(new Date(date))}</time>
              <span className="chart-track" aria-hidden="true"><span style={{ width: `${((minutes ?? 0) / maximum) * 100}%` }} /></span>
              <strong>{record ? formatDuration(minutes) : "Geen meting"}</strong>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const emptyApp = { name: "", hours: "", minutes: "" };

export function MeasurementEntry() {
  const [search] = useSearchParams();
  const navigate = useNavigate();
  const [platform, setPlatform] = useState<Platform>(search.get("toestel") === "android" ? "android" : "ios");
  const [draft, setDraft] = useState<MeasurementDraft>(() => ({
    date: localDate(), hours: "", minutes: "", pickups: "", pickupMetric: "pickups", apps: [], confirmed: true, dailyConfirmed: true,
  }));
  const [errors, setErrors] = useState<string[]>([]);
  const [records] = useState(() => {
    try { return loadMeasurements(); } catch { return []; }
  });
  function update(patch: Partial<MeasurementDraft>) {
    setErrors([]);
    setDraft((current) => ({ ...current, ...patch }));
  }
  function updateApp(index: number, patch: Partial<typeof emptyApp>) {
    setErrors([]);
    setDraft((current) => ({
      ...current,
      apps: current.apps.map((app, i) => i === index ? { ...app, ...patch } : app),
    }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const problems = validateDraft(draft);
    setErrors(problems);
    if (problems.length) return;
    try {
      saveMeasurement(toMeasurement(draft, platform, "manual"));
      const params = new URLSearchParams(getStepsSuffix(search));
      params.set("datum", draft.date);
      params.set("toestel", platform);
      navigate(`${CHECK_PATH}?${params}`);
    } catch (error) {
      setErrors([error instanceof Error ? error.message : "Opslaan is niet gelukt. Je invoer is behouden."]);
    }
  }

  return (
    <form className="work-form" noValidate onSubmit={submit}>
      <label className="work-field">Datum<input type="date" max={localDate()} value={draft.date} onChange={(event) => update({ date: event.target.value })} /></label>
      <label className="work-field">Toestel<select value={platform} onChange={(event) => setPlatform(event.target.value as Platform)}><option value="ios">iPhone</option><option value="android">Android</option></select></label>
      <fieldset className="work-fieldset">
        <legend><span className="with-inline-icon"><Icon glyph={Clock} /> Schermtijd</span></legend>
        <div className="work-columns">
          <label className="work-field">Uren<input type="number" min="0" max="24" inputMode="numeric" value={draft.hours} onChange={(event) => update({ hours: event.target.value })} /></label>
          <label className="work-field">Minuten<input type="number" min="0" max="59" inputMode="numeric" value={draft.minutes} onChange={(event) => update({ minutes: event.target.value })} /></label>
        </div>
      </fieldset>
      <div className="work-columns">
        <label className="work-field">Type telling<select value={draft.pickupMetric} onChange={(event) => update({ pickupMetric: event.target.value as PickupMetric })}>
          {Object.entries(countLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
        <label className="work-field">Aantal<input type="number" min="0" max="10000" inputMode="numeric" value={draft.pickups} onChange={(event) => update({ pickups: event.target.value })} /></label>
      </div>
      <fieldset className="work-fieldset">
        <legend><span className="with-inline-icon"><Icon glyph={LayoutGrid} /> Apps (optioneel)</span></legend>
        {draft.apps.map((app, index) => (
          <div className="work-panel fitphone-card entry-app" key={index}>
            <label className="work-field">
              Naam app
              <input type="text" maxLength={100} value={app.name} onChange={(event) => updateApp(index, { name: event.target.value })} />
            </label>
            <div className="work-columns">
              {(["hours", "minutes"] as const).map((field) => (
                <label key={field} className="work-field">
                  {field === "hours" ? "Uren" : "Minuten"}
                  <input type="number" min="0" max={field === "hours" ? "24" : "59"} inputMode="numeric" value={app[field]} onChange={(event) => updateApp(index, { [field]: event.target.value })} />
                </label>
              ))}
            </div>
            <button type="button" className="work-text-button" onClick={() => update({ apps: draft.apps.filter((_, i) => i !== index) })}>Verwijder {app.name || `app ${index + 1}`}</button>
          </div>
        ))}
        <button type="button" className="onboarding-action onboarding-secondary" disabled={draft.apps.length >= 30} onClick={() => update({ apps: [...draft.apps, emptyApp] })}><span className="with-inline-icon"><Icon glyph={Plus} size="button" /> App toevoegen</span></button>
      </fieldset>
      <details className="fitphone-card work-panel">
        <summary><span className="with-inline-icon"><Icon glyph={CircleHelp} /> Waar vind ik deze gegevens?</span></summary>
        <p>Open op je iPhone Instellingen → Schermtijd of op Android Instellingen → Digitaal welzijn. Bekijk het overzicht van de dag die je wilt invullen.</p>
      </details>
      {records.some((record) => record.date === draft.date && record.platform === platform) && (
        <p className="with-inline-icon" role="status"><Icon glyph={Info} /><span>Opslaan vervangt de bestaande meting voor deze datum en dit toestel.</span></p>
      )}
      {errors.length > 0 && <ul className="work-errors" role="alert">{errors.map((error) => <li key={error}>{error}</li>)}</ul>}
      <button className="onboarding-action onboarding-primary" type="submit">Opslaan</button>
    </form>
  );
}

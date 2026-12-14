import { Bell, ChartNoAxesColumn, ChevronRight, CircleCheck, Clock, LayoutGrid, Smartphone } from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import { checkPeriod } from "../lib/check";
import { DAY_INTRO_PATH, ENTRY_PATH, getStepsSuffix } from "../lib/navigation";
import { loadMeasurements } from "../lib/storage";
import type { CheckPeriod, Measurement } from "../lib/types";
import { Icon } from "./Icon";
import { formatDuration } from "./Overview";

const dateLabel = new Intl.DateTimeFormat("nl-NL", { dateStyle: "long", timeZone: "UTC" });
const graphDateLabel = new Intl.DateTimeFormat("nl-NL", { day: "numeric", month: "short", timeZone: "UTC" });
const countFormat = new Intl.NumberFormat("nl-NL", { maximumFractionDigits: 2 });
const countLabels = {
  pickups: "Pick-ups",
  unlocks: "Ontgrendelingen",
  activations: "Activeringen",
};

function recordKey(record: Measurement) {
  const key = `${record.date}/${record.platform}`;
  return checkPeriod(record) === "weekly" ? `${key}/week` : key;
}

export function CheckScreen() {
  const [records] = useState(() => {
    try { return loadMeasurements(); } catch { return null; }
  });
  const [params] = useSearchParams();
  const { state } = useLocation();
  const endedWeekly = params.get("periode") === "week";
  const [selection, setSelection] = useState(`${params.get("datum") ?? ""}/${params.get("toestel") ?? ""}${endedWeekly ? "/week" : ""}`);
  const chosen = records?.find((record) => recordKey(record) === selection);
  const selected = chosen ?? records?.[0];
  const suffix = getStepsSuffix(params);
  const entryParams = new URLSearchParams(suffix);
  if (chosen) entryParams.set("toestel", chosen.platform);

  return (
    <>
      {state?.checkCompleted && (
        <p className="check-success with-inline-icon" role="status"><Icon glyph={CircleCheck} /> Je Check is afgerond.</p>
      )}
      <Link className="onboarding-action onboarding-primary" to={`${ENTRY_PATH}${entryParams.size ? `?${entryParams}` : ""}`}>Gegevens invullen</Link>
      {selected && records ? (
        <>
          <label className="work-field">
            Meetdatum
            <select value={recordKey(selected)} onChange={(event) => setSelection(event.target.value)}>
              {records.map((record) => (
                <option key={recordKey(record)} value={recordKey(record)}>
                  {dateLabel.format(new Date(record.date))} · {record.platform === "ios" ? "iPhone" : "Android"}{checkPeriod(record) === "weekly" ? " · Week" : ""}
                </option>
              ))}
            </select>
          </label>
          <CheckDetails selected={selected} />
        </>
      ) : (
        <section className="fitphone-card work-panel">
          <h2>{records ? "Nog geen metingen" : "Je metingen konden niet worden geladen"}</h2>
        </section>
      )}
      <CheckProgress key={selected ? recordKey(selected) : undefined} records={records} selected={selected} />
      <Link className="fitphone-card fitphone-step day-check-link" to={`${DAY_INTRO_PATH}${suffix}`}>
        <span className="onboarding-step-icon"><Icon glyph={Clock} size="navigation" /></span>
        <div><strong>24 uur challenge</strong><p>Ontdek je dagelijkse telefoongewoontes.</p></div>
        <Icon glyph={ChevronRight} />
      </Link>
    </>
  );
}

function CheckDetails({ selected }: { selected: Measurement }) {
  const legacyApps = [...selected.apps].sort((a, b) => b.durationMinutes - a.durationMinutes);
  const isWeekly = checkPeriod(selected) === "weekly";
  const pickupLabel = selected.pickupMetric
    ? countLabels[selected.pickupMetric]
    : selected.period ? countLabels[selected.platform === "ios" ? "pickups" : "unlocks"] : "Telefoontelling";
  return (
    <>
      {isWeekly && <p className="check-average">Dagelijks gemiddelde voor deze week</p>}
      <div className="work-columns check-metrics">
        <div className="work-panel fitphone-card">
          <p className="with-inline-icon"><Icon glyph={Clock} /> <span>Schermtijd</span></p>
          <strong>{formatDuration(selected.screenTimeMinutes)}</strong>
        </div>
        {selected.notifications !== undefined && (
          <div className="work-panel fitphone-card">
            <p className="with-inline-icon"><Icon glyph={Bell} /> <span>Meldingen</span></p>
            <strong>{selected.notifications === null ? "Onbekend" : countFormat.format(selected.notifications)}</strong>
          </div>
        )}
        <div className="work-panel fitphone-card">
          <p className="with-inline-icon"><Icon glyph={Smartphone} /> <span>{pickupLabel}</span></p>
          <strong>{selected.pickups === null ? "Onbekend" : countFormat.format(selected.pickups)}</strong>
        </div>
      </div>
      {Boolean((selected.topApps ?? legacyApps).length) && (
        <section className="work-panel fitphone-card">
          <h2 className="with-inline-icon"><Icon glyph={LayoutGrid} /> Meest gebruikte apps</h2>
          {selected.topApps ? (
            <ul className="check-chips" aria-label="Meest gebruikte apps">
              {selected.topApps.map((name) => <li className="check-chip" key={name}>{name}</li>)}
            </ul>
          ) : (
            <ul className="data-list">
              {legacyApps.map((app) => <li key={app.name}><span>{app.name}</span><strong>{formatDuration(app.durationMinutes)}</strong></li>)}
            </ul>
          )}
        </section>
      )}
    </>
  );
}

export function CheckPeriodSwitch({ period, onChange }: { period: CheckPeriod; onChange: (period: CheckPeriod) => void }) {
  return (
    <div className="period-switch" role="group" aria-label="Periode">
      <button type="button" aria-pressed={period === "daily"} onClick={() => onChange("daily")}>Dag</button>
      <button type="button" aria-pressed={period === "weekly"} onClick={() => onChange("weekly")}>Week</button>
    </div>
  );
}

function CheckProgress({ records, selected }: { records: Measurement[] | null; selected?: Measurement }) {
  const [period, setPeriod] = useState<CheckPeriod>(() => selected ? checkPeriod(selected) : "daily");
  const points = (records ?? [])
    .filter((record) => selected && record.platform === selected.platform && record.date <= selected.date
      && checkPeriod(record) === period && record.screenTimeMinutes !== null)
    .slice(0, 7)
    .reverse();
  const maximum = Math.max(1, ...points.map((record) => record.screenTimeMinutes ?? 0));

  return (
    <section className="fitphone-card work-panel check-progress" aria-labelledby="check-progress-heading">
      <h2 id="check-progress-heading" className="with-inline-icon"><Icon glyph={ChartNoAxesColumn} /> Jouw voortgang</h2>
      {selected && <CheckPeriodSwitch period={period} onChange={setPeriod} />}
      <p>{period === "weekly" ? "Gemiddelde schermtijd per dag, per week" : "Schermtijd per dag"}</p>
      {points.length ? (
        <ul className="data-list check-chart" aria-label={period === "weekly" ? "Schermtijd per week, met de laatste dag van elke week" : "Schermtijd per meetdatum"}>
          {points.map(({ date, screenTimeMinutes }) => (
            <li key={date}>
              <time dateTime={date}>{graphDateLabel.format(new Date(date))}</time>
              <span className="chart-track" aria-hidden="true"><span style={{ width: `${((screenTimeMinutes ?? 0) / maximum) * 100}%` }} /></span>
              <strong>{formatDuration(screenTimeMinutes)}</strong>
            </li>
          ))}
        </ul>
      ) : (
        <div className="check-chart-empty">
          {records === null ? "Je voortgang kon niet worden geladen."
            : period === "weekly" ? "Hier verschijnt je voortgang zodra je schermtijd voor een week invult."
              : "Hier verschijnt je voortgang zodra je schermtijd voor een dag invult."}
        </div>
      )}
    </section>
  );
}

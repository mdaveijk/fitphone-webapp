import { Bell, ChartNoAxesColumn, CircleCheck, Clock, LayoutGrid, Smartphone } from "lucide-react";
import { useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import { checkPeriod } from "../lib/check";
import { ENTRY_PATH, getStepsSuffix } from "../lib/navigation";
import { loadMeasurements } from "../lib/storage";
import type { CheckPeriod, Measurement, Platform } from "../lib/types";
import { localDate } from "../lib/validation";
import { Icon } from "./Icon";
import { MonthCalendar } from "./MonthCalendar";
import { formatDuration } from "./Overview";

const dateLabel = new Intl.DateTimeFormat("nl-NL", { dateStyle: "long", timeZone: "UTC" });
const graphDateLabel = new Intl.DateTimeFormat("nl-NL", { day: "numeric", month: "short", timeZone: "UTC" });
const countFormat = new Intl.NumberFormat("nl-NL", { maximumFractionDigits: 2 });
const countLabels = {
  pickups: "Pick-ups",
  unlocks: "Ontgrendelingen",
  activations: "Activeringen",
};
const platformLabels = { ios: "iPhone", android: "Android" };

type CheckSelection = { date: string; platform: Platform; period: CheckPeriod };
type ChartMetric = "screenTimeMinutes" | "pickups" | "notifications";

function recordSelection(record: Measurement): CheckSelection {
  return { date: record.date, platform: record.platform, period: checkPeriod(record) };
}

function recordKey(record: Measurement) {
  const key = `${record.date}/${record.platform}`;
  return checkPeriod(record) === "weekly" ? `${key}/week` : key;
}

export function CheckScreen() {
  const [today] = useState(localDate);
  const [records] = useState(() => {
    try { return loadMeasurements(); } catch { return null; }
  });
  const [params] = useSearchParams();
  const { state } = useLocation();
  const [chosen, setSelection] = useState<CheckSelection | undefined>(() => {
    const saved = records?.find((record) => record.date === params.get("datum")
      && record.platform === params.get("toestel")
      && checkPeriod(record) === (params.get("periode") === "week" ? "weekly" : "daily"));
    return saved && recordSelection(saved);
  });
  const latest = records?.[0];
  const selection = chosen ?? (latest ? recordSelection(latest) : { date: today, platform: "ios", period: "daily" });
  const selected = records?.find((record) => record.date === selection.date
    && record.platform === selection.platform && checkPeriod(record) === selection.period);
  const entryParams = new URLSearchParams(getStepsSuffix(params));
  if (chosen && selected) entryParams.set("toestel", selected.platform);
  const entryDates = new Set(records?.map(({ date }) => date));

  function selectDate(date: string) {
    const entries = records?.filter((record) => record.date === date) ?? [];
    const sameDevice = entries.filter((record) => record.platform === selection.platform);
    const preferred = sameDevice.find((record) => checkPeriod(record) === selection.period) ?? sameDevice[0] ?? entries[0];
    setSelection(preferred ? recordSelection(preferred) : { ...selection, date });
  }

  return (
    <>
      {state?.checkCompleted && (
        <p className="check-success with-inline-icon" role="status"><Icon glyph={CircleCheck} /> Je Check is afgerond.</p>
      )}
      <p className="check-today">Vandaag, <time dateTime={today}>{dateLabel.format(new Date(today))}</time></p>
      <Link className="onboarding-action onboarding-primary" to={`${ENTRY_PATH}${entryParams.size ? `?${entryParams}` : ""}`}>Gegevens invullen</Link>
      {records && records.length > 0 && (
        <label className="work-field">
          Meetdatum
          <select value={selected ? recordKey(selected) : ""} onChange={(event) => {
            const record = records.find((item) => recordKey(item) === event.target.value);
            if (record) setSelection(recordSelection(record));
          }}>
            {!selected && <option value="" disabled>{dateLabel.format(new Date(selection.date))}</option>}
            {records.map((record) => (
              <option key={recordKey(record)} value={recordKey(record)}>
                {dateLabel.format(new Date(record.date))} · {platformLabels[record.platform]}{checkPeriod(record) === "weekly" ? " · Week" : ""}
              </option>
            ))}
          </select>
        </label>
      )}
      {selected ? <CheckDetails selected={selected} /> : (
        <section className="fitphone-card work-panel">
          <h2>{records?.length ? "Geen meting op deze datum" : records ? "Nog geen metingen" : "Je metingen konden niet worden geladen"}</h2>
        </section>
      )}
      <MonthCalendar today={today} selectedDate={selection.date} entryDates={entryDates} entryLabel="meting opgeslagen" onSelect={selectDate} />
      <CheckHistoryChart key={`${selection.platform}/${selection.period}`} records={records} selection={selection} />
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

function CheckHistoryChart({ records, selection }: { records: Measurement[] | null; selection: CheckSelection }) {
  const [period, setPeriod] = useState(selection.period);
  const [metric, setMetric] = useState<ChartMetric>("screenTimeMinutes");
  const { date, platform } = selection;
  const month = date.slice(0, 7);
  const entries = (records ?? [])
    .filter((record) => record.platform === platform && record.date.startsWith(`${month}-`) && checkPeriod(record) === period)
    .reverse();
  const pickupTypes = [...new Set(entries.flatMap(({ pickupMetric }) => pickupMetric ? [pickupMetric] : []))];
  const mixedPickupTypes = pickupTypes.length > 1;
  const metrics = {
    screenTimeMinutes: "Schermtijd",
    pickups: mixedPickupTypes ? "Telefoontellingen" : countLabels[pickupTypes[0] ?? (platform === "ios" ? "pickups" : "unlocks")],
    notifications: "Meldingen",
  };
  const hasValues = entries.some((entry) => entry[metric] != null);
  const maximum = Math.max(1, ...entries.map((entry) => entry[metric] ?? 0));

  return (
    <section className="fitphone-card work-panel check-history" aria-labelledby="check-history-heading">
      <h2 id="check-history-heading" className="with-inline-icon"><Icon glyph={ChartNoAxesColumn} /> Gebruik over tijd</h2>
      <CheckPeriodSwitch period={period} onChange={setPeriod} />
      <div className="check-chart-metrics" role="group" aria-label="Meting">
        {(Object.keys(metrics) as ChartMetric[]).map((field) => (
          <button key={field} type="button" aria-pressed={metric === field} onClick={() => setMetric(field)}>{metrics[field]}</button>
        ))}
      </div>
      <p>{Boolean(records?.length) && `${platformLabels[platform]} · `}{period === "weekly" ? "Dagelijkse gemiddelden per week. De datum is de laatste dag van de week." : "Dagmetingen"}</p>
      {hasValues ? (
        <ul className="check-chart" tabIndex={0} aria-label={`${metrics[metric]} per ${period === "weekly" ? "week" : "dag"}`}>
          {entries.map((entry) => {
            const value = entry[metric];
            return (
              <li key={entry.date} data-selected={entry.date === date}>
                <time dateTime={entry.date}>{graphDateLabel.format(new Date(entry.date))}</time>
                <div className="check-chart-value">
                  <strong>{value == null ? "Onbekend" : metric === "screenTimeMinutes" ? formatDuration(value) : countFormat.format(value)}</strong>
                  {metric === "pickups" && mixedPickupTypes && entry.pickupMetric && <span>{countLabels[entry.pickupMetric]}</span>}
                </div>
                <span className="check-chart-track" aria-hidden="true">
                  {value != null && <span className="check-chart-bar" style={{ height: `${value / maximum * 100}%` }} />}
                </span>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="check-chart-empty">
          {records === null ? "De grafiek kon niet worden geladen." : "Geen gegevens voor deze meting in deze maand."}
        </div>
      )}
    </section>
  );
}

import type { Ref } from "react";
import { formatJournalDate, journalQuestions, journalRatingLabels } from "../lib/journal";
import type { Wellbeing } from "../lib/wellbeing";
import { MonthCalendar } from "./MonthCalendar";

const legacyQuestions = [
  { id: "challenges", label: "Tevreden over je challenges?", max: 10 },
  { id: "mood", label: "Hoe voel je je?", max: 5 },
  { id: "screenUse", label: "Hoe gezond was je schermgebruik?", max: 10 },
  { id: "goals", label: "Tevreden over je doelen?", max: 10 },
] as const;

export function JournalOverview({ data, today, selectedDate, heading, notice, onSelect, onAdd, onEdit, onReturn }: {
  data: Wellbeing;
  today: string;
  selectedDate: string;
  heading: Ref<HTMLHeadingElement>;
  notice: string;
  onSelect: (date: string) => void;
  onAdd: () => void;
  onEdit: () => void;
  onReturn: () => void;
}) {
  const entry = data.dailyJournal?.[selectedDate];
  const legacy = data.journal?.[selectedDate];
  const entryDates = new Set([...Object.keys(data.dailyJournal ?? {}), ...Object.keys(data.journal ?? {})]);

  return (
    <section className="journal-overview">
      <h1 className="fitphone-heading journal-title" tabIndex={-1} ref={heading}>Dagboek</h1>
      <MonthCalendar today={today} selectedDate={selectedDate} entryDates={entryDates} entryLabel="reflectie ingevuld" onSelect={onSelect} />
      <section className="journal-day-summary" aria-labelledby="journal-entry-date">
        <h2 id="journal-entry-date">{entry && selectedDate === today ? "Vandaag ingevuld" : formatJournalDate(selectedDate)}</h2>
        {notice && <p className="work-feedback" role="status">{notice}</p>}
        {entry && (
          <>
            <dl className="journal-answers">
              {journalQuestions.map(({ id, label }) => (
                <div key={id}><dt>{label}</dt><dd>{journalRatingLabels[entry[id]]}</dd></div>
              ))}
            </dl>
            <button type="button" className="onboarding-action onboarding-secondary journal-action" onClick={onEdit}>Reflectie bewerken</button>
          </>
        )}
        {legacy && (
          <details className="journal-legacy" key={selectedDate} open={!entry}>
            <summary>Eerdere vragen</summary>
            <dl className="journal-answers">
              {legacyQuestions.flatMap(({ id, label, max }) => {
                const answer = legacy[id];
                return typeof answer === "number" && Number.isInteger(answer) && answer >= 1 && answer <= max
                  ? [<div key={id}><dt>{label}</dt><dd>{answer} / {max}</dd></div>]
                  : [];
              })}
            </dl>
          </details>
        )}
        {!entry && !legacy && <p className="journal-no-entry">Geen reflectie op deze dag.</p>}
        {!entry && selectedDate < today && (
          <button type="button" className="onboarding-action onboarding-primary journal-action" onClick={onAdd}>Reflectie toevoegen</button>
        )}
      </section>
      {!data.dailyJournal?.[today] && (
        <button className={`onboarding-action journal-action ${selectedDate === today ? "onboarding-primary" : "onboarding-secondary"}`} type="button" onClick={onReturn}>
          Naar je reflectie
        </button>
      )}
    </section>
  );
}

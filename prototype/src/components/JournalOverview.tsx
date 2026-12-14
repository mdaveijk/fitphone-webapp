import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLayoutEffect, useRef, type KeyboardEvent, type Ref } from "react";
import { formatJournalDate, journalQuestions, journalRatingLabels } from "../lib/journal";
import { isValidDate, localDate } from "../lib/validation";
import type { Wellbeing } from "../lib/wellbeing";
import { Icon } from "./Icon";

const weekdays = [
  ["Ma", "Maandag"], ["Di", "Dinsdag"], ["Wo", "Woensdag"], ["Do", "Donderdag"],
  ["Vr", "Vrijdag"], ["Za", "Zaterdag"], ["Zo", "Zondag"],
] as const;
const monthFormat = new Intl.DateTimeFormat("nl-NL", { month: "long", year: "numeric" });
const dayFormat = new Intl.DateTimeFormat("nl-NL", { dateStyle: "full" });

const legacyQuestions = [
  { id: "challenges", label: "Tevreden over je challenges?", max: 10 },
  { id: "mood", label: "Hoe voel je je?", max: 5 },
  { id: "screenUse", label: "Hoe gezond was je schermgebruik?", max: 10 },
  { id: "goals", label: "Tevreden over je doelen?", max: 10 },
] as const;

function calendarMonth(date: string) {
  const first = new Date(`${date.slice(0, 7)}-01T12:00:00`);
  const next = new Date(first);
  next.setMonth(next.getMonth() + 1, 0);
  return { first, offset: (first.getDay() + 6) % 7, length: next.getDate() };
}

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
  const { first, offset, length } = calendarMonth(selectedDate);
  const month = selectedDate.slice(0, 7);
  const todayMonth = today.slice(0, 7);
  const entry = data.dailyJournal?.[selectedDate];
  const legacy = data.journal?.[selectedDate];
  const monthLabel = monthFormat.format(first);
  const selectedButton = useRef<HTMLButtonElement>(null);
  const focusSelected = useRef(false);

  useLayoutEffect(() => {
    if (!focusSelected.current) return;
    selectedButton.current?.focus();
    focusSelected.current = false;
  }, [selectedDate]);

  function hasEntry(date: string) {
    return data.dailyJournal?.[date] !== undefined || data.journal?.[date] !== undefined;
  }

  function changeMonth(direction: number) {
    const target = new Date(first);
    target.setMonth(target.getMonth() + direction);
    const start = localDate(target);
    const targetMonth = start.slice(0, 7);
    if (targetMonth === todayMonth) {
      onSelect(today);
      return;
    }
    const firstEntry = [...Object.keys(data.dailyJournal ?? {}), ...Object.keys(data.journal ?? {})]
      .filter((date) => date.startsWith(`${targetMonth}-`) && isValidDate(date)).sort()[0];
    onSelect(firstEntry ?? start);
  }

  function moveSelection(event: KeyboardEvent<HTMLButtonElement>) {
    const offsets = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 } as const;
    const delta = offsets[event.key as keyof typeof offsets];
    if (delta === undefined) return;
    event.preventDefault();
    const target = new Date(`${selectedDate}T12:00:00`);
    target.setDate(target.getDate() + delta);
    const date = localDate(target);
    if (!date.startsWith(`${month}-`) || date > today) return;
    focusSelected.current = true;
    onSelect(date);
  }

  return (
    <section className="journal-overview">
      <h1 className="fitphone-heading journal-title" tabIndex={-1} ref={heading}>Dagboek</h1>
      <section className="journal-calendar" aria-labelledby="journal-month">
        <div className="journal-month-bar">
          <button type="button" className="journal-month-button" aria-label="Vorige maand" onClick={() => changeMonth(-1)}><Icon glyph={ChevronLeft} size="button" /></button>
          <h2 id="journal-month" aria-live="polite">{monthLabel}</h2>
          <button type="button" className="journal-month-button" aria-label="Volgende maand" aria-disabled={month >= todayMonth} onClick={() => {
            if (month < todayMonth) changeMonth(1);
          }}><Icon glyph={ChevronRight} size="button" /></button>
        </div>
        <table className="journal-month-grid" aria-labelledby="journal-month">
          <thead><tr>{weekdays.map(([short, full]) => <th key={short} scope="col" aria-label={full}>{short}</th>)}</tr></thead>
          <tbody>
            {Array.from({ length: Math.ceil((offset + length) / 7) }, (_, week) => (
              <tr key={week}>
                {weekdays.map(([short], index) => {
                  const day = week * 7 + index - offset + 1;
                  if (day < 1 || day > length) return <td key={short} />;
                  const date = `${month}-${String(day).padStart(2, "0")}`;
                  const available = date <= today;
                  const marked = available && hasEntry(date);
                  const selected = date === selectedDate;
                  return (
                    <td key={short}>
                      <button
                        type="button"
                        className="journal-day"
                        aria-label={`${dayFormat.format(new Date(`${date}T12:00:00`))}${marked ? ", reflectie ingevuld" : ""}`}
                        aria-pressed={selected}
                        aria-current={date === today ? "date" : undefined}
                        disabled={!available}
                        data-entry={marked}
                        tabIndex={selected ? 0 : -1}
                        ref={selected ? selectedButton : undefined}
                        onClick={() => onSelect(date)}
                        onKeyDown={moveSelection}
                      >{day}</button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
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

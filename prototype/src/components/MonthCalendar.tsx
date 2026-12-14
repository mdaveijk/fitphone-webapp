import { ChevronLeft, ChevronRight } from "lucide-react";
import { useId, useLayoutEffect, useRef, type KeyboardEvent } from "react";
import { isValidDate, localDate } from "../lib/validation";
import { Icon } from "./Icon";

const weekdays = [
  ["Ma", "Maandag"], ["Di", "Dinsdag"], ["Wo", "Woensdag"], ["Do", "Donderdag"],
  ["Vr", "Vrijdag"], ["Za", "Zaterdag"], ["Zo", "Zondag"],
] as const;
const monthFormat = new Intl.DateTimeFormat("nl-NL", { month: "long", year: "numeric" });
const dayFormat = new Intl.DateTimeFormat("nl-NL", { dateStyle: "full" });

export function MonthCalendar({ today, selectedDate, entryDates, entryLabel, onSelect }: {
  today: string;
  selectedDate: string;
  entryDates: ReadonlySet<string>;
  entryLabel: string;
  onSelect: (date: string) => void;
}) {
  const heading = useId();
  const month = selectedDate.slice(0, 7);
  const todayMonth = today.slice(0, 7);
  const first = new Date(`${month}-01T12:00:00`);
  const last = new Date(first);
  last.setMonth(last.getMonth() + 1, 0);
  const offset = (first.getDay() + 6) % 7;
  const length = last.getDate();
  const selectedButton = useRef<HTMLButtonElement>(null);
  const focusSelected = useRef(false);

  useLayoutEffect(() => {
    if (!focusSelected.current) return;
    selectedButton.current?.focus();
    focusSelected.current = false;
  }, [selectedDate]);

  function changeMonth(direction: number) {
    const target = new Date(first);
    target.setMonth(target.getMonth() + direction);
    const start = localDate(target);
    const targetMonth = start.slice(0, 7);
    if (targetMonth === todayMonth) {
      onSelect(today);
      return;
    }
    const firstEntry = [...entryDates].filter((date) => date.startsWith(`${targetMonth}-`) && isValidDate(date)).sort()[0];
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
    <section className="month-calendar" aria-labelledby={heading}>
      <div className="month-calendar-bar">
        <button type="button" className="month-calendar-nav" aria-label="Vorige maand" onClick={() => changeMonth(-1)}><Icon glyph={ChevronLeft} size="button" /></button>
        <h2 id={heading} aria-live="polite">{monthFormat.format(first)}</h2>
        <button type="button" className="month-calendar-nav" aria-label="Volgende maand" aria-disabled={month >= todayMonth} onClick={() => {
          if (month < todayMonth) changeMonth(1);
        }}><Icon glyph={ChevronRight} size="button" /></button>
      </div>
      <table className="month-calendar-grid" aria-labelledby={heading}>
        <thead><tr>{weekdays.map(([short, full]) => <th key={short} scope="col" aria-label={full}>{short}</th>)}</tr></thead>
        <tbody>
          {Array.from({ length: Math.ceil((offset + length) / 7) }, (_, week) => (
            <tr key={week}>
              {weekdays.map(([short], index) => {
                const day = week * 7 + index - offset + 1;
                if (day < 1 || day > length) return <td key={short} />;
                const date = `${month}-${String(day).padStart(2, "0")}`;
                const available = date <= today;
                const marked = available && entryDates.has(date);
                const selected = date === selectedDate;
                return (
                  <td key={short}>
                    <button
                      type="button"
                      className="month-calendar-day"
                      aria-label={`${dayFormat.format(new Date(`${date}T12:00:00`))}${marked ? `, ${entryLabel}` : ""}`}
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
  );
}

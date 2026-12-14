import { Check, Plus } from "lucide-react";
import { useLayoutEffect, useRef, useState, type FormEvent, type Ref } from "react";
import { formatJournalDate, isJournalEntry, journalQuestions, type JournalEntry } from "../lib/journal";
import { localDate } from "../lib/validation";
import { getWellbeing, saveJournalEntry } from "../lib/wellbeing";
import { Icon } from "./Icon";
import { JournalOverview } from "./JournalOverview";
import { SatisfactionScale } from "./SatisfactionScale";

type CalendarDraft = { mode: "create" | "edit"; answers: Partial<JournalEntry> };

function JournalSuccess({ heading, onDone }: { heading: Ref<HTMLHeadingElement>; onDone: () => void }) {
  return (
    <section className="journal-screen journal-success">
      <div className="journal-success-content">
        <div className="journal-success-art" aria-hidden="true">
          <span className="journal-success-ring journal-success-outer" />
          <span className="journal-success-ring journal-success-inner" />
          <span className="journal-success-ring journal-success-check"><Icon glyph={Check} size="featured" /></span>
          {Array.from({ length: 5 }, (_, index) => <span className="journal-sparkle" key={index}><Icon glyph={Plus} size="navigation" /></span>)}
        </div>
        <h1 className="fitphone-heading journal-title" tabIndex={-1} ref={heading} aria-describedby="journal-saved">Een moment voor jezelf.</h1>
        <p>Goed dat je vandaag even hebt stilgestaan bij je smartphonegebruik.</p>
        <p id="journal-saved">Je reflectie is opgeslagen.</p>
      </div>
      <button className="onboarding-action onboarding-primary journal-action" type="button" onClick={onDone}>Klaar voor vandaag</button>
    </section>
  );
}

export function JournalScreen() {
  const [today] = useState(localDate);
  const [data, setData] = useState(getWellbeing);
  const [view, setView] = useState<"questions" | "success" | "overview">(() => data.dailyJournal?.[today] ? "overview" : "questions");
  const [selectedDate, setSelectedDate] = useState(today);
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Partial<JournalEntry>>({});
  const [calendarDraft, setCalendarDraft] = useState<CalendarDraft>();
  const [notice, setNotice] = useState("");
  const [error, setError] = useState(false);
  const submitted = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const screen = `${view}:${step}`;
  const previousScreen = useRef(screen);

  useLayoutEffect(() => {
    if (previousScreen.current === screen) return;
    previousScreen.current = screen;
    heading.current?.closest(".fitphone-scroll")?.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [screen]);

  const question = journalQuestions[step];
  const lastStep = step === journalQuestions.length - 1;
  const answers = calendarDraft?.answers ?? draft;
  const rating = answers[question.id];
  const canContinue = lastStep ? isJournalEntry(answers) : rating !== undefined;
  const isEditing = calendarDraft?.mode === "edit";

  function showQuestions(entry?: CalendarDraft) {
    submitted.current = false;
    setError(false);
    setNotice("");
    setCalendarDraft(entry);
    setStep(0);
    setView("questions");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canContinue || submitted.current) return;
    if (!lastStep) {
      setStep(step + 1);
      return;
    }
    if (!isJournalEntry(answers)) return;

    submitted.current = true;
    try {
      setData(saveJournalEntry(calendarDraft ? selectedDate : today, answers, calendarDraft?.mode ?? "create"));
      if (calendarDraft) {
        setCalendarDraft(undefined);
        setNotice(isEditing ? "Je wijzigingen zijn opgeslagen." : "Je reflectie is opgeslagen.");
        setView("overview");
      } else {
        setSelectedDate(today);
        setView("success");
      }
    } catch {
      submitted.current = false;
      setError(true);
    }
  }

  if (view === "success") return <JournalSuccess heading={heading} onDone={() => setView("overview")} />;
  if (view === "overview") {
    const selectedEntry = data.dailyJournal?.[selectedDate];
    return (
      <JournalOverview
        data={data}
        today={today}
        selectedDate={selectedDate}
        heading={heading}
        notice={notice}
        onSelect={(date) => {
          setSelectedDate(date);
          setNotice("");
        }}
        onAdd={() => showQuestions({ mode: "create", answers: {} })}
        onEdit={() => {
          if (selectedEntry) showQuestions({ mode: "edit", answers: selectedEntry });
        }}
        onReturn={() => showQuestions()}
      />
    );
  }

  return (
    <section className="journal-screen journal-questions">
      <header className="journal-intro">
        <p>{calendarDraft ? formatJournalDate(selectedDate) : "Jouw dagelijkse reflectie"}</p>
        <h1 className="fitphone-heading journal-title">
          {isEditing ? "Reflectie bewerken" : calendarDraft ? "Reflectie toevoegen" : "Hoe was jouw dag?"}
        </h1>
      </header>
      <form className="journal-form" onSubmit={submit}>
        <div className="journal-progress">
          <div className="journal-progress-segments" aria-hidden="true">
            {journalQuestions.map(({ id }, index) => <span key={id} data-active={index <= step} />)}
          </div>
          <p id="journal-position">Vraag {step + 1} van {journalQuestions.length}</p>
        </div>
        <h2 className="journal-question" id="journal-question" ref={heading} tabIndex={-1} aria-describedby="journal-position">
          {question.prompt}{"context" in question && <> <span>{question.context}</span></>}
        </h2>
        <SatisfactionScale
          key={question.id}
          name={question.id}
          labelledBy="journal-question"
          value={rating}
          onChange={(value) => {
            if (calendarDraft) setCalendarDraft({ ...calendarDraft, answers: { ...calendarDraft.answers, [question.id]: value } });
            else setDraft({ ...draft, [question.id]: value });
            setError(false);
          }}
        />
        {error && <p className="work-feedback" role="alert">Opslaan is niet gelukt. Je antwoorden zijn behouden.</p>}
        <div className="journal-controls">
          {step > 0 && (
            <button type="button" className="onboarding-action onboarding-secondary journal-action" onClick={() => {
              setError(false);
              setStep(step - 1);
            }}>Terug</button>
          )}
          <button type="submit" className="onboarding-action onboarding-primary journal-action" disabled={!canContinue}>
            {lastStep ? "Opslaan" : "Volgende"}
          </button>
        </div>
        {calendarDraft && (
          <button type="button" className="work-text-button journal-history-action" onClick={() => {
            setCalendarDraft(undefined);
            setView("overview");
          }}>{isEditing ? "Bewerken annuleren" : "Toevoegen annuleren"}</button>
        )}
        {!calendarDraft && step === 0 && (
          <button type="button" className="work-text-button journal-history-action" onClick={() => {
            setSelectedDate(today);
            setView("overview");
          }}>Bekijk de kalender</button>
        )}
      </form>
    </section>
  );
}

import { Clock, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { dayHabits, dayStrategies, getAnswerCounts, getChallengeAction, isAssessmentComplete, updateHabitAnswer, type DayHabit } from "../lib/day-habits";
import { DAY_INTRO_PATH, DAY_OVERVIEW_PATH, DAY_QUESTIONS_PATH } from "../lib/navigation";
import { DayClockLegend, DayHabitClock } from "./DayHabitClock";
import { HabitAnswerButtons, useDayHabits } from "./DayHabitControls";
import { Icon } from "./Icon";

export function DayHabitsHomeCard() {
  const { data, save, feedback } = useDayHabits();
  const [moment, setMoment] = useState<DayHabit>();
  const answers = data.assessment?.answers;
  const highlighted = dayHabits.filter(({ id }) => data.active?.[id]).map(({ id }) => id);
  const { yes, answered } = getAnswerCounts(answers);
  const complete = isAssessmentComplete(data.assessment);
  const path = complete ? DAY_OVERVIEW_PATH : data.assessment ? DAY_QUESTIONS_PATH : DAY_INTRO_PATH;
  const label = complete ? "Bekijk jouw dag" : data.assessment ? "Ga verder" : "Ontdek jouw dag";

  function updateStrategy(habit: DayHabit, value: string) {
    const strategy = dayStrategies.find(({ id }) => id === value);
    save((current) => {
      const active = { ...current.active };
      const selection = { ...current.selection };
      if (strategy) active[habit.id] = { strategy: strategy.id, startedAt: active[habit.id]?.startedAt ?? Date.now() };
      else delete active[habit.id];
      delete selection[habit.id];
      return { ...current, active, selection };
    });
  }

  const strategy = moment && data.active?.[moment.id]?.strategy;
  return (
    <section className="fitphone-card day-dashboard" aria-labelledby="day-dashboard-title">
      <header className="day-dashboard-copy">
        <h2 id="day-dashboard-title">Jouw 24 uur</h2>
        <p>Kies een moment om je antwoord of challenge aan te passen.</p>
      </header>
      <DayHabitClock
        habits={dayHabits}
        answers={answers}
        highlighted={highlighted}
        highlightLabel="actieve challenge"
        onSelect={setMoment}
        centre={{ icon: Clock, value: `${complete ? yes : answered} / ${dayHabits.length}`, label: complete ? "Doe ik al" : "Beantwoord" }}
      />
      <DayClockLegend highlighted={highlighted.length ? "active" : undefined} />
      <Link className="onboarding-action onboarding-secondary" to={`${path}?van=home`}>{label}</Link>
      {moment && (
        <DayMomentDialog
          moment={moment}
          answer={answers?.[moment.id]}
          onAnswer={(value) => save((current) => updateHabitAnswer(current, moment.id, value, "clock"))}
          onClose={() => setMoment(undefined)}
        >
          {(answers?.[moment.id] === false || strategy) && (
            <label className="work-field">
              Aanpak voor dit moment
              <select value={strategy ?? ""} onChange={(event) => updateStrategy(moment, event.target.value)}>
                <option value="">Geen challenge</option>
                {dayStrategies.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
              </select>
            </label>
          )}
          {strategy && <p className="day-note">{getChallengeAction(moment, strategy)}</p>}
          {feedback}
        </DayMomentDialog>
      )}
    </section>
  );
}

function DayMomentDialog({
  moment, answer, onAnswer, onClose, children,
}: {
  moment: DayHabit;
  answer?: boolean | null;
  onAnswer: (value: boolean) => void;
  onClose: () => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);

  function close() {
    dialog.current?.close();
    onClose();
  }

  return (
    <dialog className="fitphone-card day-moment-dialog" ref={dialog} aria-labelledby="day-moment-title" onCancel={(event) => {
      event.preventDefault();
      close();
    }}>
      <div className="day-moment-dialog-content">
        <header>
          <h2 id="day-moment-title" className="with-inline-icon"><Icon glyph={moment.icon} size="button" />{moment.label}</h2>
          <button type="button" className="work-back" aria-label="Sluiten" onClick={close} autoFocus><Icon glyph={X} size="navigation" /></button>
        </header>
        <h3 id="day-moment-question">{moment.question}</h3>
        <HabitAnswerButtons value={answer} onAnswer={onAnswer} labelledBy="day-moment-question" />
        {children}
        <button type="button" className="onboarding-action onboarding-primary" onClick={close}>Klaar</button>
      </div>
    </dialog>
  );
}

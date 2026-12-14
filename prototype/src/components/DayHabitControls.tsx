import { CircleAlert, CircleCheck, CircleX } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router";
import type { DayHabits } from "../lib/day-habits";
import { getStepsSuffix } from "../lib/navigation";
import { saveWellbeing } from "../lib/wellbeing";
import { Icon } from "./Icon";
import { useWellbeing } from "./useWellbeing";

export function useDaySuffix() {
  const [params] = useSearchParams();
  return params.get("van") === "home" ? "?van=home" : getStepsSuffix(params);
}

export function useDayHabits() {
  const wellbeing = useWellbeing();
  const [error, setError] = useState(false);

  function save(update: (current: DayHabits) => DayHabits) {
    try {
      const saved = saveWellbeing((current) => ({ dayHabits: update(current.dayHabits ?? {}) }));
      setError(false);
      return saved.dayHabits;
    } catch {
      setError(true);
    }
  }

  return {
    data: wellbeing.dayHabits ?? {},
    wellbeing,
    save,
    feedback: error && (
      <p className="work-feedback with-inline-icon" role="alert">
        <Icon glyph={CircleAlert} />
        <span>Opslaan is niet gelukt. Probeer het opnieuw.</span>
      </p>
    ),
  };
}

export function HabitAnswerButtons({
  value, onAnswer, labelledBy,
}: {
  value?: boolean | null;
  onAnswer: (answer: boolean) => void;
  labelledBy: string;
}) {
  return (
    <div className="day-answer-buttons" role="group" aria-labelledby={labelledBy}>
      <button type="button" data-status="yes" aria-pressed={value === true} onClick={() => onAnswer(true)}>
        <Icon glyph={CircleCheck} size="navigation" /> Ja
      </button>
      <button type="button" data-status="no" aria-pressed={value === false} onClick={() => onAnswer(false)}>
        <Icon glyph={CircleX} size="navigation" /> Nee
      </button>
    </div>
  );
}

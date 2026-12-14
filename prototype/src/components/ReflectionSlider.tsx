import { useId, type CSSProperties } from "react";

export function ReflectionSlider({ question, low, high, value, onChange }: {
  question: string;
  low: string;
  high: string;
  value?: number;
  onChange: (value: number) => void;
}) {
  const id = useId();
  const position = value ?? 5;

  return (
    <div className="fitphone-card check-rating" data-answered={value !== undefined} style={{ "--check-rating-fill": `${(value ?? 0) * 10}%` } as CSSProperties}>
      <div className="check-rating-label">
        <label htmlFor={id}>{question}</label>
        <strong aria-hidden="true">{value ?? "—"}</strong>
      </div>
      <input
        id={id}
        className="check-rating-input"
        type="range"
        min={0}
        max={10}
        step={1}
        value={position}
        aria-valuetext={value === undefined ? "Nog niet beantwoord" : `${value} van 10`}
        aria-describedby={`${id}-labels`}
        onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
        onClick={(event) => {
          if (value === undefined) onChange(event.currentTarget.valueAsNumber);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            if (value === undefined) onChange(event.currentTarget.valueAsNumber);
          }
        }}
      />
      <div className="check-rating-endpoints" id={`${id}-labels`}>
        <span>0 · {low}</span>
        <span>10 · {high}</span>
      </div>
    </div>
  );
}

import { Check, Frown, Laugh, Meh, Smile, createLucideIcon } from "lucide-react";
import { journalRatingLabels, type JournalRating } from "../lib/journal";
import { Icon } from "./Icon";

const DeepFrown = createLucideIcon("DeepFrown", [
  ["path", { d: "M15 10V9M9 10V9M8 17q4-6 8 0", key: "expression" }],
  ["circle", { cx: "12", cy: "12", r: "10", key: "face" }],
]);

const faces = [
  { value: 1, glyph: DeepFrown },
  { value: 2, glyph: Frown },
  { value: 3, glyph: Meh },
  { value: 4, glyph: Smile },
  { value: 5, glyph: Laugh },
] as const;

export function SatisfactionScale({ name, labelledBy, value, onChange }: {
  name: string;
  labelledBy: string;
  value?: JournalRating;
  onChange: (value: JournalRating) => void;
}) {
  return (
    <div className="satisfaction-scale">
      <div className="satisfaction-options" role="radiogroup" aria-labelledby={labelledBy} aria-required="true">
        {faces.map(({ value: rating, glyph }) => (
          <label className="satisfaction-option" key={rating}>
            <input
              type="radio"
              name={name}
              value={rating}
              aria-label={journalRatingLabels[rating]}
              checked={value === rating}
              onChange={() => onChange(rating)}
            />
            <span className="satisfaction-tile" aria-hidden="true">
              <span className="satisfaction-face"><Icon glyph={glyph} size="featured" /></span>
              {value === rating && <span className="satisfaction-mark"><Icon glyph={Check} /></span>}
            </span>
          </label>
        ))}
      </div>
      <div className="satisfaction-endpoints" aria-hidden="true">
        <span>{journalRatingLabels[1]}</span>
        <span>{journalRatingLabels[5]}</span>
      </div>
      <p className="satisfaction-selection" role="status" data-selected={value !== undefined}>
        {value === undefined ? "Maak een keuze" : journalRatingLabels[value]}
      </p>
    </div>
  );
}

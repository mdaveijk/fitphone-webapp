import { Check, Circle, CircleCheck, CircleX, X, type LucideIcon } from "lucide-react";
import { useId } from "react";
import type { DayHabit, HabitAnswers, HabitId } from "../lib/day-habits";
import { Icon } from "./Icon";

const centreX = 175;
const centreY = 135;
const outerRadius = 105;
const innerRadius = 55;
const middleRadius = (outerRadius + innerRadius) / 2;

function point(angle: number, xRadius: number, yRadius = xRadius) {
  const radians = angle * Math.PI / 180;
  return [centreX + xRadius * Math.cos(radians), centreY + yRadius * Math.sin(radians)];
}

function arc(radius: number, start: number, end: number, clockwise: boolean) {
  return `A ${radius} ${radius} 0 ${Math.abs(end - start) > 180 ? 1 : 0} ${clockwise ? 1 : 0} ${point(end, radius).join(" ")}`;
}

function segment(inner: number, outer: number, start: number, end: number) {
  return `M ${point(start, outer).join(" ")} ${arc(outer, start, end, true)} L ${point(end, inner).join(" ")} ${arc(inner, end, start, false)} Z`;
}

const legend = {
  yes: { label: "Doe ik al", icon: CircleCheck },
  no: { label: "Doe ik nog niet", icon: CircleX },
  empty: { label: "Nog niet ingevuld", icon: Circle },
};

function getStatus(answer: boolean | null | undefined) {
  if (answer === true) return "yes";
  if (answer === false) return "no";
  return "empty";
}

export function DayClockLegend({ highlighted }: { highlighted?: "chosen" | "active" }) {
  return (
    <ul className="day-legend" aria-label="Legenda">
      {Object.entries(legend).map(([status, { label, icon }]) => (
        <li key={status} data-status={status}><Icon glyph={icon} />{label}</li>
      ))}
      {highlighted && (
        <li><span className="day-legend-outline" aria-hidden="true" />{highlighted === "active" ? "Actieve challenge" : "Gekozen moment"}</li>
      )}
    </ul>
  );
}

type Props = {
  habits: readonly DayHabit[];
  answers?: HabitAnswers;
  current?: HabitId;
  highlighted?: readonly HabitId[];
  highlightLabel?: string;
  fill?: { id: HabitId; before: boolean | null | undefined; answer: boolean };
  centre: { icon?: LucideIcon; value?: string; label?: string };
  onSelect?: (habit: DayHabit) => void;
};

export function DayHabitClock({
  habits, answers = {}, current, highlighted = [], highlightLabel = "gekozen moment", fill, centre, onSelect,
}: Props) {
  const id = useId();
  const angle = 360 / habits.length;
  const gap = Math.min(1.7, angle / 10);
  const describeHabit = (habit: DayHabit) => [
    habit.label,
    legend[getStatus(answers[habit.id])].label,
    current === habit.id && "huidige vraag",
    highlighted.includes(habit.id) && highlightLabel,
  ].filter(Boolean).join(", ");

  return (
    <svg
      className="day-clock"
      viewBox="0 0 350 270"
      role={onSelect ? "group" : "img"}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-description`}
    >
      <title id={`${id}-title`}>Jouw 24 uur</title>
      <desc id={`${id}-description`}>{habits.map(describeHabit).join(". ")}.</desc>
      <circle className="day-clock-centre" cx={centreX} cy={centreY} r={innerRadius - 3} />
      {habits.map((habit, index) => {
        const status = getStatus(answers[habit.id]);
        const start = -90 + index * angle + gap;
        const end = start + angle - 2 * gap;
        const midpoint = (start + end) / 2;
        const shape = segment(innerRadius, outerRadius, start, end);
        const marked = highlighted.includes(habit.id);
        const active = current === habit.id;
        const fillChange = fill?.id === habit.id && fill.answer === answers[habit.id] ? fill : undefined;
        const maskId = `${id}-fill-${habit.id}`;
        const [iconX, iconY] = point(midpoint, middleRadius);
        const [labelX, labelY] = point(midpoint, 147, 126);
        return (
          <g
            key={habit.id}
            data-habit={habit.id}
            data-status={status}
            role={onSelect ? "button" : undefined}
            tabIndex={onSelect ? 0 : undefined}
            aria-label={onSelect ? `Aanpassen: ${describeHabit(habit)}` : undefined}
            onClick={onSelect ? (event) => {
              event.currentTarget.focus();
              onSelect(habit);
            } : undefined}
            onKeyDown={onSelect ? (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onSelect(habit);
              }
            } : undefined}
          >
            <path className="day-clock-sector" data-status={fillChange ? getStatus(fillChange.before) : status} d={shape} />
            {fillChange && (
              <g key={status}>
                <mask id={maskId} maskUnits="userSpaceOnUse" x="0" y="0" width="350" height="270">
                  <path
                    className="day-clock-fill"
                    d={`M ${point(start, middleRadius).join(" ")} ${arc(middleRadius, start, end, true)}`}
                    pathLength="1"
                    strokeWidth={outerRadius - innerRadius + 6}
                  />
                </mask>
                <path className="day-clock-sector" data-status={status} d={shape} mask={`url(#${maskId})`} />
              </g>
            )}
            {(active || marked) && (
              <path
                className="day-clock-outline"
                data-chosen={marked || undefined}
                d={segment(innerRadius - 2.5, outerRadius + 3, start - 0.6, end + 0.6)}
              />
            )}
            <g className="day-clock-symbol" transform={`translate(${iconX - 10}, ${iconY - (status === "empty" ? 10 : 14)})`}>
              <Icon glyph={habit.icon} size="button" />
              {status !== "empty" && (
                <g transform="translate(5, 19)">
                  {status === "yes" ? <Check size={10} strokeWidth={2.75} /> : <X size={10} strokeWidth={2.75} />}
                </g>
              )}
            </g>
            {onSelect && <path className="day-clock-interaction" d={shape} />}
            <g className="day-clock-label" data-current={active || undefined} transform={`translate(${labelX}, ${labelY})`}>
              <g transform="translate(-8, -13)"><Icon glyph={habit.icon} /></g>
              <text y="16" textAnchor="middle">{habit.clockLabel}</text>
            </g>
          </g>
        );
      })}
      <g className="day-clock-caption" textAnchor="middle">
        {centre.icon && (
          <g transform={`translate(${centreX - 12}, ${centreY - 34})`}><Icon glyph={centre.icon} size="navigation" /></g>
        )}
        {centre.value && <text className="day-clock-value" x={centreX} y={centreY + (centre.icon ? 12 : 5)}>{centre.value}</text>}
        {centre.label && <text x={centreX} y={centreY + (centre.icon ? 28 : 23)}>{centre.label}</text>}
      </g>
    </svg>
  );
}

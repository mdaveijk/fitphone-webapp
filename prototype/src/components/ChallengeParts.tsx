import { Check, ChevronLeft, ChevronRight, Heart, Target, type LucideIcon } from "lucide-react";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { Link } from "react-router";
import { getSituation } from "../lib/challenges";
import { dayStrategies, getStrategy, type StrategyId } from "../lib/day-habits";
import { Icon } from "./Icon";

type Back = { label: string } & ({ to: string } | { onClick: () => void });

export function ChallengePage({ title, back, eyebrow, art, children }: {
  title: string; back?: Back; eyebrow?: string; art?: ReactNode; children: ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    heading.current?.closest(".fitphone-scroll")?.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [title]);

  return (
    <main className={`onboarding-main onboarding-detail fitphone-scroll challenge-page${art ? " challenge-success" : ""}`}>
      <title>{`${title} · Fitphone`}</title>
      <header className="challenge-heading">
        {back && ("to" in back
          ? <Link className="challenge-back" to={back.to}><Icon glyph={ChevronLeft} size="button" />{back.label}</Link>
          : <button className="challenge-back" type="button" onClick={back.onClick}><Icon glyph={ChevronLeft} size="button" />{back.label}</button>)}
        {art}
        {eyebrow && <p>{eyebrow}</p>}
        <h1 className="onboarding-title" tabIndex={-1} ref={heading}>{title}</h1>
      </header>
      {children}
    </main>
  );
}

export function StrategyChoices({ onChoose, to }: {
  onChoose?: (id: StrategyId) => void; to?: (id: StrategyId) => string;
}) {
  return (
    <ul className="challenge-list challenge-strategies">
      {dayStrategies.map(({ id, label, description, icon }) => {
        const content = <>
          <Icon glyph={icon} size="navigation" />
          <span><strong>{label}</strong><small>{description}</small></span>
          <Icon glyph={ChevronRight} />
        </>;
        return (
          <li key={id}>
            {to ? <Link to={to(id)} className="challenge-choice">{content}</Link>
              : <button type="button" className="challenge-choice" onClick={() => onChoose?.(id)}>{content}</button>}
          </li>
        );
      })}
    </ul>
  );
}

export function ChallengeOption<T extends string | number>({ name, value, checked, onChange, children, icon, type = "radio", tile }: {
  name: string; value: T; checked: boolean; onChange: (value: T) => void; children: ReactNode;
  icon?: LucideIcon; type?: "radio" | "checkbox"; tile?: boolean;
}) {
  return (
    <label className="challenge-option">
      <input type={type} name={name} value={value} checked={checked} onChange={() => onChange(value)} />
      <span className="challenge-choice" data-tile={tile || undefined}>
        {icon && <Icon glyph={icon} size={tile ? "navigation" : "button"} />}
        <span>{children}</span>
        <span className="challenge-option-mark" data-kind={type} aria-hidden="true">
          {checked && <Icon glyph={Check} />}
        </span>
      </span>
    </label>
  );
}

export function ChallengeSummaryContent({ title, situation, strategies, commitments, goal, heading = "h2" }: {
  title: string; situation: string; strategies: readonly StrategyId[]; commitments: readonly string[];
  goal?: string; heading?: "h2" | "h3";
}) {
  const Moment = getSituation(situation);
  const Strategy = getStrategy(strategies[0]);
  const Heading = heading;
  const context = [situation !== "anytime" && Moment?.label !== title && Moment?.label,
    ...strategies.map((strategy) => getStrategy(strategy)?.label)].filter(Boolean).join(" · ");
  return (
    <>
      <header className="challenge-summary-heading">
        <Icon glyph={situation !== "anytime" && Moment ? Moment.icon : Strategy?.icon ?? Target} size="navigation" />
        <div>
          <Heading>{title}</Heading>
          {context && <p>{context}</p>}
        </div>
      </header>
      {commitments.length === 1 ? <p>{commitments[0]}</p> : (
        <ul className="challenge-list challenge-commitments">
          {commitments.map((sentence) => <li key={sentence}><Icon glyph={Check} /><span>{sentence}</span></li>)}
        </ul>
      )}
      {goal && <p className="challenge-goal"><Icon glyph={Heart} /><span>Mijn doel: {goal}</span></p>}
    </>
  );
}

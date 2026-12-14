import { Check, ChevronRight, type LucideIcon } from "lucide-react";
import { Link, type To } from "react-router";
import { Icon } from "./Icon";

export type TopicTheme = "peach" | "lavender" | "sage" | "rose" | "blue" | "sand";

type TopicCardProps = {
  title: string;
  description?: string;
  icon: LucideIcon;
  theme: TopicTheme;
  decoration?: "orbit" | "waves" | "none";
  layout?: "tile" | "row";
  disabled?: boolean;
} & (
  | { variant: "selectable"; selected: boolean; onSelect: (selected: boolean) => void }
  | { variant: "navigation"; to: To; state?: unknown }
);

export function TopicCard(props: TopicCardProps) {
  const { title, description, icon, theme, decoration = "orbit", layout, disabled } = props;
  const selectable = props.variant === "selectable";
  const artwork = (
    <>
      <span className="topic-decoration" data-decoration={decoration} aria-hidden="true" />
      <span className="topic-symbol"><Icon glyph={icon} size="category" /></span>
      <span className="topic-copy">
        <strong>{title}</strong>
        {description && <span className="topic-description">{description}</span>}
      </span>
      <span className="topic-indicator" aria-hidden="true">
        <Icon glyph={selectable ? Check : ChevronRight} />
      </span>
    </>
  );

  if (selectable) {
    return (
      <label className="topic-card" data-topic-theme={theme} data-variant={props.variant} data-layout={layout}>
        <input type="checkbox" checked={props.selected} disabled={disabled} onChange={(event) => props.onSelect(event.target.checked)} />
        {artwork}
      </label>
    );
  }

  if (disabled) {
    return (
      <span className="topic-card" data-topic-theme={theme} data-variant={props.variant} data-layout={layout} role="link" aria-disabled="true">
        {artwork}
      </span>
    );
  }

  return (
    <Link className="topic-card" data-topic-theme={theme} data-variant={props.variant} data-layout={layout} to={props.to} state={props.state}>
      {artwork}
    </Link>
  );
}

import type { MouseEventHandler } from "react";
import { Icon, type IconName } from "./Icon";

export type TopicTheme = "peach" | "lavender" | "sage" | "rose" | "blue" | "sand";

type TopicCardProps = {
  title: string;
  description?: string;
  icon: IconName;
  theme: TopicTheme;
  decoration?: "orbit" | "waves" | "none";
  disabled?: boolean;
} & (
  | { variant: "selectable"; selected: boolean; onSelect: (selected: boolean) => void }
  | { variant: "navigation"; href: string; onClick?: MouseEventHandler<HTMLAnchorElement> }
);

export function TopicCard(props: TopicCardProps) {
  const { title, description, icon, theme, decoration = "orbit", disabled } = props;
  const selectable = props.variant === "selectable";
  const artwork = (
    <>
      <span className="topic-decoration" data-decoration={decoration} aria-hidden="true" />
      <span className="topic-symbol"><Icon name={icon} size={26} /></span>
      <span className="topic-copy">
        <strong>{title}</strong>
        {description && <span className="topic-description">{description}</span>}
      </span>
      <span className="topic-indicator" aria-hidden="true">
        <Icon name={selectable ? "check" : "arrow"} size={15} />
      </span>
    </>
  );

  if (selectable) {
    return (
      <label className="topic-card" data-topic-theme={theme} data-variant={props.variant}>
        <input type="checkbox" checked={props.selected} disabled={disabled} onChange={(event) => props.onSelect(event.target.checked)} />
        {artwork}
      </label>
    );
  }

  return (
    <a
      className="topic-card"
      data-topic-theme={theme}
      data-variant={props.variant}
      href={disabled ? undefined : props.href}
      role={disabled ? "link" : undefined}
      aria-disabled={disabled || undefined}
      onClick={disabled ? undefined : props.onClick}
    >
      {artwork}
    </a>
  );
}

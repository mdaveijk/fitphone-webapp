import { ChevronLeft, ChevronRight, Play, type LucideIcon } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { Link, Outlet, useMatch, useSearchParams } from "react-router";
import { FITPHONE_STEPS } from "../lib/fitphone-steps";
import { HOME_PATH, METHOD_PATH, NAME_PATH, SETTINGS_PATH, STEPS_PATH, WELCOME_PATH, getStepsSuffix } from "../lib/navigation";
import { CircularNavigation } from "./CircularNavigation";
import { Icon } from "./Icon";
import { ThemeToggle } from "./ThemeToggle";

const INTRO_VIDEO_URL = "https://www.youtube.com/watch?v=Vi4BNek2lWU&pp=ygUYRml0cGhvbmUgZGUgdmllciBzdGFwcGVu";

export function Onboarding({ variant }: { variant?: "name" | "work" }) {
  const [params] = useSearchParams();
  const isSettings = useMatch(SETTINGS_PATH) !== null;
  const fromSteps = getStepsSuffix(params) !== "";
  const brandTo = fromSteps || isSettings || params.get("van") === "home" ? HOME_PATH : WELCOME_PATH;

  return (
    <div className={`onboarding${variant === "work" ? " fitphone-viewport" : variant === "name" ? " onboarding-name" : ""}`}>
      <div className={variant === "work" ? "onboarding-shell fitphone-shell" : "onboarding-shell"}>
        <header className={`fitphone-topbar onboarding-header${variant === "work" ? " fitphone-header" : ""}`}>
          {variant === "name" && (
            <Link className="name-entry-back" to={WELCOME_PATH} aria-label="Terug naar welkom">
              <Icon glyph={ChevronLeft} size="button" />
            </Link>
          )}
          <Link className="onboarding-brand" to={brandTo}>
            <img src="/fitphone-logo.png" width="28" height="28" alt="" />
            Fitphone
          </Link>
          {!isSettings && <ThemeToggle />}
        </header>
        <Outlet />
      </div>
    </div>
  );
}

export function WelcomeScreen() {
  return (
    <main className="onboarding-main">
      <title>Welkom bij Fitphone</title>
      <h1 className="onboarding-title">Welkom bij Fitphone!</h1>
      <CircularNavigation steps={FITPHONE_STEPS} />
      <div className="onboarding-actions">
        <Link className="onboarding-action onboarding-primary" to={NAME_PATH}>Aan de slag!</Link>
        <Link className="onboarding-action onboarding-secondary" to={METHOD_PATH}>Hoe werkt het?</Link>
        <a className="onboarding-video" href={INTRO_VIDEO_URL} target="_blank" rel="noopener noreferrer">
          <Icon glyph={Play} />
          <span>Bekijk de introductievideo</span>
        </a>
      </div>
    </main>
  );
}

export function WorkPage({
  title,
  back,
  section,
  beforeTitle,
  focusTitle = false,
  children,
}: {
  title: string;
  back?: { label: string } & ({ to: string; keepStepsSource?: boolean } | { onClick: () => void });
  section?: { label: string; icon: LucideIcon };
  beforeTitle?: ReactNode;
  focusTitle?: boolean;
  children: ReactNode;
}) {
  const [params] = useSearchParams();
  const heading = useRef<HTMLHeadingElement>(null);
  const questionnaire = Boolean(beforeTitle);
  useEffect(() => {
    if (questionnaire || focusTitle) heading.current?.focus({ preventScroll: true });
  }, [focusTitle, questionnaire, title]);
  const suffix = getStepsSuffix(params);
  const defaultBack: { to: string; label: string; keepStepsSource?: boolean } = suffix
    ? { to: STEPS_PATH, label: "Terug naar stappen" }
    : params.get("van") === "home"
      ? { to: HOME_PATH, label: "Terug naar Home" }
      : { to: WELCOME_PATH, label: "Terug naar welkom" };
  const destination = back ?? defaultBack;

  return (
    <main className="onboarding-main onboarding-detail fitphone-scroll">
      <title>{`${title} · Fitphone`}</title>
      <div className="work-heading" data-section={section?.label} data-questionnaire={questionnaire || undefined}>
        {"onClick" in destination ? (
          <button type="button" className="work-back" onClick={destination.onClick} aria-label={destination.label}>
            <Icon glyph={ChevronLeft} size="button" />
          </button>
        ) : (
          <Link className="work-back" to={destination.keepStepsSource ? `${destination.to}${suffix}` : destination.to} aria-label={destination.label}>
            <Icon glyph={ChevronLeft} size="button" />
          </Link>
        )}
        {section && <span className="work-section with-inline-icon"><Icon glyph={section.icon} size="button" />{section.label}</span>}
        {beforeTitle}
        <h1 className="onboarding-title" ref={heading} tabIndex={questionnaire || focusTitle ? -1 : undefined}>{title}</h1>
      </div>
      {children}
    </main>
  );
}

export function MethodScreen() {
  const [params] = useSearchParams();
  const suffix = getStepsSuffix(params);

  return (
    <WorkPage title="Hoe werkt het?">
      <ol className="onboarding-method">
        {FITPHONE_STEPS.map(({ href, title, icon, description }) => (
          <li key={href}>
            <Link to={`${href}${suffix}`}>
              <span className="onboarding-step-icon"><Icon glyph={icon} size="category" /></span>
              <div>
                <strong>{title}</strong>
                <p>{description}</p>
              </div>
              <Icon glyph={ChevronRight} />
            </Link>
          </li>
        ))}
      </ol>
    </WorkPage>
  );
}

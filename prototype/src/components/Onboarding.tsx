import { readOnboardingName } from "../lib/onboarding-name";
import { CircularNavigation, type FitphoneStep } from "./CircularNavigation";
import { Icon } from "./Icon";
import { NameEntry, PersonalGreeting } from "./NameEntry";

const INTRO_VIDEO_URL = "https://www.youtube.com/watch?v=Vi4BNek2lWU&pp=ygUYRml0cGhvbmUgZGUgdmllciBzdGFwcGVu";
const INTRO_VIDEO_PATH = "/introductievideo";
const METHOD_PATH = "/hoe-werkt-het";
const NAME_PATH = "/je-naam";

const steps = [
  {
    href: "/check",
    title: "Check",
    icon: "chart",
    description: "Krijg inzicht in je smartphonegebruik.",
  },
  {
    href: "/choose",
    title: "Choose",
    icon: "target",
    description: "Kies waar je je aandacht aan wilt besteden.",
  },
  {
    href: "/challenge",
    title: "Challenge",
    icon: "bolt",
    description: "Probeer gezondere gewoontes uit met je smartphone.",
  },
  {
    href: "/change",
    title: "Change",
    icon: "sprout",
    description: "Kijk terug en houd vast wat voor jou werkt.",
  },
] as const satisfies readonly FitphoneStep[];

export function Onboarding({ path }: { path: string }) {
  const step = steps.find((item) => item.href === path);
  const isMethod = path === METHOD_PATH;
  const isVideo = path === INTRO_VIDEO_PATH;
  const isName = path === NAME_PATH;
  const isWelcome = !step && !isMethod && !isVideo && !isName;
  const title = isName ? "Wat is je naam?" : step?.title ?? (isMethod ? "Hoe werkt het?" : "Introductievideo");

  return (
    <div className={isName ? "onboarding onboarding-name" : "onboarding"}>
      <title>{isWelcome ? "Welkom bij Fitphone" : `${title} · Fitphone`}</title>
      <div className="onboarding-shell">
        <header className="onboarding-header">
          {isName && (
            <a className="name-entry-back" href="/" aria-label="Terug naar welkom">
              <Icon name="arrow-right" size={24} />
            </a>
          )}
          <a className="onboarding-brand" href="/">
            <img src="/favicon.svg" width="28" height="28" alt="" />
            Fitphone
          </a>
        </header>
        {isName ? (
          <NameEntry title={title} nextHref={steps[0].href} />
        ) : isWelcome ? (
          <main className="onboarding-main">
            <h1 className="onboarding-title">Welkom bij Fitphone!</h1>
            <CircularNavigation steps={steps} />
            <div className="onboarding-actions">
              <a
                className="onboarding-action onboarding-primary"
                href={NAME_PATH}
              >
                Aan de slag!
              </a>
              <a
                className="onboarding-action onboarding-secondary"
                href={METHOD_PATH}
              >
                Hoe werkt het?
              </a>
              <a
                className="onboarding-video"
                href={INTRO_VIDEO_URL || INTRO_VIDEO_PATH}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Icon name="play" size={15} />
                <span>Bekijk de introductievideo</span>
              </a>
            </div>
          </main>
        ) : (
          <main className="onboarding-main onboarding-detail">
            {step && (
              <span className="onboarding-step-icon">
                <Icon name={step.icon} size={26} />
              </span>
            )}
            <h1 className="onboarding-title">{title}</h1>
            {path === steps[0].href && <PersonalGreeting name={readOnboardingName()} />}
            {isMethod ? (
              <ol className="onboarding-method">
                {steps.map(({ href, title, icon, description }) => (
                  <li key={href}>
                    <a href={href}>
                      <span className="onboarding-step-icon">
                        <Icon name={icon} size={22} />
                      </span>
                      <div>
                        <strong>{title}</strong>
                        <p>{description}</p>
                      </div>
                      <Icon name="arrow" size={17} />
                    </a>
                  </li>
                ))}
              </ol>
            ) : (
              <p>{step?.description ?? "De introductievideo is nog niet beschikbaar."}</p>
            )}
            <a className="onboarding-action onboarding-secondary" href="/">
              Terug naar welkom
            </a>
          </main>
        )}
      </div>
    </div>
  );
}

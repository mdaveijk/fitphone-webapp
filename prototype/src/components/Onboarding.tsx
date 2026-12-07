import { FITPHONE_STEPS } from "../lib/fitphone-steps";
import { CHALLENGE_DETAIL_PATH, CHECK_PATH, ENTRY_PATH, FROM_STEPS, HOME_PATH, METHOD_PATH, NAME_PATH, SETTINGS_PATH, STEPS_PATH, WELCOME_PATH } from "../lib/navigation";
import { CheckScreen, MeasurementEntry } from "./CheckScreens";
import { CircularNavigation } from "./CircularNavigation";
import { Icon } from "./Icon";
import { NameEntry } from "./NameEntry";
import { ChallengeDetail, ChallengeScreen, ChangeScreen, ChooseScreen, SettingsScreen } from "./WellbeingScreens";

const INTRO_VIDEO_URL = "https://www.youtube.com/watch?v=Vi4BNek2lWU&pp=ygUYRml0cGhvbmUgZGUgdmllciBzdGFwcGVu";
const INTRO_VIDEO_PATH = "/introductievideo";
const NAME_TITLE = "Wat is je naam?";
const PAGE_TITLES: Partial<Record<string, string>> = {
  [NAME_PATH]: NAME_TITLE,
  [METHOD_PATH]: "Hoe werkt het?",
  [INTRO_VIDEO_PATH]: "Introductievideo",
  [ENTRY_PATH]: "Gegevens invullen",
  [CHALLENGE_DETAIL_PATH]: "24-uurschallenge",
  [SETTINGS_PATH]: "Instellingen",
};

export function Onboarding({ path }: { path: string }) {
  const step = FITPHONE_STEPS.find((item) => item.href === path);
  const isMethod = path === METHOD_PATH;
  const isName = path === NAME_PATH;
  const isEntry = path === ENTRY_PATH;
  const isChallengeDetail = path === CHALLENGE_DETAIL_PATH;
  const isSettings = path === SETTINGS_PATH;
  const fromSteps = new URLSearchParams(window.location.search).get("van") === "stappen";
  const suffix = fromSteps ? FROM_STEPS : "";
  const title = step?.title ?? PAGE_TITLES[path];
  const screenClass = isName ? "onboarding-name" : title ? "onboarding-work" : "";
  const back = isEntry ? { href: `${CHECK_PATH}${suffix}`, label: "Terug naar Check" }
    : isChallengeDetail ? { href: `/challenge${suffix}`, label: "Terug naar Challenge" }
    : isSettings ? { href: HOME_PATH, label: "Terug naar Home" }
    : fromSteps ? { href: STEPS_PATH, label: "Terug naar stappen" }
    : { href: WELCOME_PATH, label: "Terug naar welkom" };

  let content;
  switch (path) {
    case CHECK_PATH: content = <CheckScreen suffix={suffix} />; break;
    case ENTRY_PATH: content = <MeasurementEntry suffix={suffix} />; break;
    case "/choose": content = <ChooseScreen />; break;
    case "/challenge": content = <ChallengeScreen suffix={suffix} />; break;
    case CHALLENGE_DETAIL_PATH: content = <ChallengeDetail suffix={suffix} />; break;
    case "/change": content = <ChangeScreen />; break;
    case SETTINGS_PATH: content = <SettingsScreen />; break;
    default: content = <p>De introductievideo is nog niet beschikbaar.</p>;
  }

  return (
    <div className={`onboarding ${screenClass}`}>
      <title>{title ? `${title} · Fitphone` : "Welkom bij Fitphone"}</title>
      <div className="onboarding-shell">
        <header className="onboarding-header">
          {isName && (
            <a className="name-entry-back" href={WELCOME_PATH} aria-label="Terug naar welkom">
              <Icon name="arrow-right" size={24} />
            </a>
          )}
          <a className="onboarding-brand" href={fromSteps || isSettings ? HOME_PATH : WELCOME_PATH}>
            <img src="/fitphone-logo.png" width="28" height="28" alt="" />
            Fitphone
          </a>
        </header>
        {isName ? (
          <NameEntry title={NAME_TITLE} />
        ) : !title ? (
          <main className="onboarding-main">
            <h1 className="onboarding-title">Welkom bij Fitphone!</h1>
            <CircularNavigation steps={FITPHONE_STEPS} />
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
            <div className="work-heading">
              <a className="work-back" href={back.href} aria-label={back.label}>
                <Icon name="arrow-right" size={23} />
              </a>
              <h1 className="onboarding-title">{title}</h1>
            </div>
            {isMethod ? (
              <ol className="onboarding-method">
                {FITPHONE_STEPS.map(({ href, title, icon, description }) => (
                  <li key={href}>
                    <a href={fromSteps ? `${href}${FROM_STEPS}` : href}>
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
            ) : content}
          </main>
        )}
      </div>
    </div>
  );
}

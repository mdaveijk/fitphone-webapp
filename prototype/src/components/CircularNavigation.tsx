import { useEffect, useState } from "react";
import { Icon, type IconName } from "./Icon";

export type FitphoneStep = {
  href: string;
  title: string;
  icon: IconName;
  description: string;
};

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

export function CircularNavigation({
  steps,
}: {
  steps: readonly [FitphoneStep, FitphoneStep, FitphoneStep, FitphoneStep];
}) {
  const [paused, setPaused] = useState(
    () => window.matchMedia(REDUCED_MOTION).matches,
  );

  useEffect(() => {
    const preference = window.matchMedia(REDUCED_MOTION);
    function pauseForReducedMotion(event: MediaQueryListEvent) {
      if (event.matches) setPaused(true);
    }
    preference.addEventListener("change", pauseForReducedMotion);
    return () => preference.removeEventListener("change", pauseForReducedMotion);
  }, []);

  function pause() {
    setPaused(true);
  }

  return (
    <div className="circular-navigation" data-paused={paused}>
      <nav className="orbit" aria-label="De vier stappen van Fitphone">
        <div className="orbit-track" aria-hidden="true" />
        <p className="orbit-centre">
          Fitphone<span>.</span>
        </p>
        <ul className="orbit-rotator" id="fitphone-steps" role="list">
          {steps.map(({ href, title, icon }) => (
            <li className="orbit-node" key={href}>
              <a
                className="orbit-link"
                href={href}
                onPointerDown={pause}
                onFocus={pause}
                onClick={pause}
              >
                <Icon name={icon} size={26} />
                {title}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <button
        className="orbit-control"
        type="button"
        aria-controls="fitphone-steps"
        onClick={() => setPaused((current) => !current)}
      >
        <Icon name={paused ? "play" : "pause"} size={14} />
        {paused ? "Hervat animatie" : "Pauzeer animatie"}
      </button>
    </div>
  );
}

import { Pause, Play } from "lucide-react";
import { useEffect, useState, type CSSProperties } from "react";
import { NavLink } from "react-router";
import type { FitphoneStep } from "../lib/fitphone-steps";
import { Icon } from "./Icon";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

export function CircularNavigation({
  steps,
}: {
  steps: readonly FitphoneStep[];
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
      <nav className="orbit" aria-label="De stappen van Fitphone">
        <div className="orbit-track" aria-hidden="true" />
        <p className="orbit-centre">
          Fitphone<span>.</span>
        </p>
        <ul className="orbit-rotator" id="fitphone-steps" role="list">
          {steps.map(({ href, title, icon }, index) => (
            <li className="orbit-node" key={href} style={{ "--orbit-angle": `${index * 360 / steps.length - 90}deg` } as CSSProperties}>
              <NavLink
                className="orbit-link"
                to={href}
                onPointerDown={pause}
                onFocus={pause}
                onClick={pause}
              >
                <Icon glyph={icon} size="navigation" />
                {title}
              </NavLink>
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
        <Icon glyph={paused ? Play : Pause} size="button" />
        {paused ? "Hervat animatie" : "Pauzeer animatie"}
      </button>
    </div>
  );
}

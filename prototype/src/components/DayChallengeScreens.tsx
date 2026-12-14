import { Footprints, Target } from "lucide-react";
import { useState } from "react";
import { Link, Navigate } from "react-router";
import {
  canSelectHabit, dayHabits, dayStrategies, getChallengeAction, getSelectedHabits,
  isAssessmentComplete, type DayHabits, type HabitId,
} from "../lib/day-habits";
import {
  CHOOSE_PATH, DAY_CHOOSE_PATH, DAY_INTRO_PATH, DAY_QUESTIONS_PATH, DAY_SETUP_PATH, HOME_PATH,
} from "../lib/navigation";
import { DayClockLegend, DayHabitClock } from "./DayHabitClock";
import { useDayHabits, useDaySuffix } from "./DayHabitControls";
import { Icon } from "./Icon";
import { WorkPage } from "./Onboarding";

const chooseSection = { label: "Choose", icon: Footprints };
const challengeSection = { label: "Challenge", icon: Target };
export const changeHabitTitle = "Gewoonte doorbreken";
export const changeHabitDescription = "Zijn er momenten waarop je je telefoon minder zou willen gebruiken? Kies een gewoonte die je wilt veranderen.";

export function DayChooseHabit() {
  const suffix = useDaySuffix();
  const { data, save, feedback } = useDayHabits();
  const { assessment } = data;
  const completed = isAssessmentComplete(assessment);
  const options = dayHabits.filter(({ id }) => assessment?.answers[id] === false);
  const chosen = getSelectedHabits(data).map(({ id }) => id);
  const choose = `${CHOOSE_PATH}${suffix}`;

  function toggle(id: HabitId, checked: boolean) {
    save((current) => {
      if (!canSelectHabit(current, id)) return current;
      const selection = { ...current.selection };
      if (checked) selection[id] ??= {};
      else delete selection[id];
      return { ...current, selection };
    });
  }

  return (
    <WorkPage title={changeHabitTitle} section={chooseSection} back={{ to: choose, label: "Terug naar Choose" }}>
      <div className="day-flow">
        <p className="day-intro-copy">{changeHabitDescription}</p>
        {completed ? (
          <>
            <DayHabitClock habits={dayHabits} answers={assessment?.answers} highlighted={chosen} centre={{
              icon: Target, value: String(chosen.length), label: "Gekozen",
            }} />
            <DayClockLegend highlighted="chosen" />
            {options.length > 0 ? (
              <fieldset className="day-options">
                <legend>Kies één of meer momenten</legend>
                {options.map(({ id, label, icon }) => (
                  <label key={id} className="day-option">
                    <span className="day-option-icon"><Icon glyph={icon} size="navigation" /></span>
                    <span>
                      <strong>{label}</strong>
                      {data.active?.[id] && <small>Challenge loopt</small>}
                    </span>
                    <input type="checkbox" checked={chosen.includes(id)} disabled={!canSelectHabit(data, id)} onChange={(event) => toggle(id, event.target.checked)} />
                  </label>
                ))}
              </fieldset>
            ) : <p className="day-note">Je hebt op alle vragen Ja geantwoord. Je kunt verder met je persoonlijke doelen.</p>}
            {feedback}
            {chosen.length > 0 && (
              <Link className="onboarding-action onboarding-primary" to={`${DAY_SETUP_PATH}${suffix}`}>Kies mijn challenge</Link>
            )}
            {chosen.length === 0 && options.some(({ id }) => canSelectHabit(data, id)) && (
              <button type="button" className="onboarding-action onboarding-primary" disabled>Kies mijn challenge</button>
            )}
            <Link className="day-text-action" to={choose}>Naar persoonlijke doelen</Link>
          </>
        ) : (
          <>
            <p className="day-note">Vul eerst de vragen in om te zien welke momenten je zou willen veranderen.</p>
            <Link className="onboarding-action onboarding-primary" to={`${assessment ? DAY_QUESTIONS_PATH : DAY_INTRO_PATH}${suffix}`}>
              {assessment ? "Ga verder met de vragen" : "Ontdek jouw dag"}
            </Link>
          </>
        )}
      </div>
    </WorkPage>
  );
}

export function DayChallengeSetup() {
  const suffix = useDaySuffix();
  const { data, save, feedback } = useDayHabits();
  const [started, setStarted] = useState(false);
  const chosen = getSelectedHabits(data);
  const choose = `${DAY_CHOOSE_PATH}${suffix}`;
  if (started) return <Navigate to={HOME_PATH} replace />;
  if (!isAssessmentComplete(data.assessment) || !chosen.length) return <Navigate to={choose} replace />;
  const ready = chosen.every(({ id }) => data.selection?.[id]?.strategy);

  function start() {
    const now = Date.now();
    const saved = save((current) => {
      const moments = getSelectedHabits(current);
      if (!moments.length || !isAssessmentComplete(current.assessment)
        || !moments.every(({ id }) => current.selection?.[id]?.strategy)) return current;
      const active = { ...current.active };
      const selection = { ...current.selection };
      for (const { id } of moments) {
        const strategy = selection[id]?.strategy;
        if (strategy) active[id] = { strategy, startedAt: now };
        delete selection[id];
      }
      return { ...current, selection, active };
    });
    if (saved && chosen.every(({ id }) => saved.active?.[id])) setStarted(true);
  }

  return (
    <WorkPage title="Hoe wil je dit aanpakken?" section={challengeSection} back={{ to: choose, label: "Terug naar je gekozen momenten" }}>
      <div className="day-flow">
        <p className="day-intro-copy">Kies per moment een aanpak die bij je past.</p>
        <DayHabitClock habits={dayHabits} answers={data.assessment?.answers} highlighted={chosen.map(({ id }) => id)} centre={{
          icon: chosen.length === 1 ? chosen[0].icon : Target, value: String(chosen.length), label: chosen.length === 1 ? "Moment" : "Momenten",
        }} />
        <DayClockLegend highlighted="chosen" />
        {chosen.map((habit) => (
          <fieldset className="day-options" key={habit.id}>
            <legend><span className="day-moment with-inline-icon"><Icon glyph={habit.icon} size="button" />{habit.label}</span></legend>
            {dayStrategies.map(({ id, icon, label, description }) => (
              <label className="day-option" key={id}>
                <span className="day-option-icon"><Icon glyph={icon} size="navigation" /></span>
                <span><strong>{label}</strong><small>{description}</small></span>
                <input
                  type="radio"
                  name={habit.id}
                  checked={data.selection?.[habit.id]?.strategy === id}
                  onChange={() => save((current) => current.selection?.[habit.id] && canSelectHabit(current, habit.id) ? {
                    ...current, selection: { ...current.selection, [habit.id]: { strategy: id } },
                  } : current)}
                />
              </label>
            ))}
          </fieldset>
        ))}
        <section className="day-note day-confirmation">
          <h2>{chosen.length === 1 ? "Jouw challenge" : "Jouw challenges"}</h2>
          <ul className="day-list">
            {chosen.map((habit) => {
              const strategy = data.selection?.[habit.id]?.strategy;
              return <li key={habit.id}>{strategy ? getChallengeAction(habit, strategy) : `Kies een aanpak voor ${habit.label.toLocaleLowerCase("nl")}.`}</li>;
            })}
          </ul>
        </section>
        {feedback}
        <button type="button" className="onboarding-action onboarding-primary" disabled={!ready} onClick={start}>Start mijn challenge</button>
        <Link className="day-text-action" to={choose}>{chosen.length === 1 ? "Kies een ander moment" : "Pas je momenten aan"}</Link>
      </div>
    </WorkPage>
  );
}

export function DayChallengeCard({ data }: { data: DayHabits }) {
  const suffix = useDaySuffix();
  const active = dayHabits.filter(({ id }) => data.active?.[id]);
  const hasDraft = getSelectedHabits(data).length > 0;
  if (!active.length && !hasDraft) return null;
  return (
    <section className="work-panel fitphone-card day-challenge-card">
      <h2>Challenges uit jouw 24 uur</h2>
      {active.length > 0 && (
        <>
          <ul className="day-list day-active-list">
            {active.map((habit) => {
              const strategy = data.active?.[habit.id]?.strategy;
              return strategy && <li key={habit.id}><Icon glyph={habit.icon} /><span>{getChallengeAction(habit, strategy)}</span></li>;
            })}
          </ul>
          <Link className="day-text-action" to={HOME_PATH}>Pas aan op je klok</Link>
        </>
      )}
      {hasDraft && <Link className="day-text-action" to={`${DAY_SETUP_PATH}${suffix}`}>Maak je challenge klaar</Link>}
    </section>
  );
}

import { ChevronRight, Footprints, Target } from "lucide-react";
import { Link, Navigate } from "react-router";
import { activeChallengeMoments, getChallenges } from "../lib/challenge-store";
import { dayHabits, getSelectedHabits, isAssessmentComplete } from "../lib/day-habits";
import { CHALLENGE_PATH, CHOOSE_PATH, DAY_CHOOSE_PATH, DAY_INTRO_PATH, DAY_QUESTIONS_PATH, newChallengePath } from "../lib/navigation";
import { DayClockLegend, DayHabitClock } from "./DayHabitClock";
import { useDaySuffix } from "./DayHabitControls";
import { Icon } from "./Icon";
import { WorkPage } from "./Onboarding";
import { useWellbeing } from "./useWellbeing";

const chooseSection = { label: "Choose", icon: Footprints };
export const changeHabitTitle = "Gewoonte doorbreken";

export function DayChooseHabit() {
  const suffix = useDaySuffix();
  const data = useWellbeing();
  const { assessment, selection } = data.dayHabits ?? {};
  const completed = isAssessmentComplete(assessment);
  const options = dayHabits.filter(({ id }) => assessment?.answers[id] === false);
  const active = activeChallengeMoments(getChallenges(data));
  const choose = `${CHOOSE_PATH}${suffix}`;
  return (
    <WorkPage title={changeHabitTitle} section={chooseSection} back={{ to: choose, label: "Terug naar Choose" }}>
      <div className="day-flow">
        <p className="day-intro-copy">Zijn er momenten waarop je je telefoon minder zou willen gebruiken? Kies een gewoonte die je wilt veranderen.</p>
        {completed ? (
          <>
            <DayHabitClock habits={dayHabits} answers={assessment?.answers} highlighted={active} highlightLabel="actieve challenge"
              centre={{ icon: Target, value: String(options.length), label: "Momenten" }} />
            <DayClockLegend highlighted={active.length ? "active" : undefined} />
            {options.length > 0 ? (
              <section className="challenge-section" aria-labelledby="day-choose-heading">
                <h2 id="day-choose-heading">Kies een moment</h2>
                <ul className="challenge-list">
                  {options.map(({ id, label, icon }) => (
                    <li key={id}>
                      <Link className="challenge-choice" to={newChallengePath(suffix, { situation: id, selectedMoment: id, strategy: selection?.[id]?.strategy })}>
                        <Icon glyph={icon} size="navigation" />
                        <span><strong>{label}</strong>{active.includes(id) && <small>Challenge loopt</small>}</span>
                        <Icon glyph={ChevronRight} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : <p className="day-note">Je hebt op alle vragen Ja geantwoord. Je kunt verder met je persoonlijke doelen.</p>}
            <Link className="day-text-action" to={choose}>Naar persoonlijke doelen</Link>
          </>
        ) : (
          <>
            <p className="day-note">Vul de vragen in om te zien welke momenten je zou willen veranderen.</p>
            <Link className="onboarding-action onboarding-primary" to={`${assessment ? DAY_QUESTIONS_PATH : DAY_INTRO_PATH}${suffix}`}>
              {assessment ? "Ga verder met de vragen" : "Ontdek jouw dag"}
            </Link>
            <Link className="day-text-action" to={`${CHALLENGE_PATH}${suffix}`}>Naar Challenge</Link>
          </>
        )}
      </div>
    </WorkPage>
  );
}

export function DayChallengeSetup() {
  const suffix = useDaySuffix();
  const data = useWellbeing().dayHabits ?? {};
  const [picked] = getSelectedHabits(data);
  return <Navigate to={picked ? newChallengePath(suffix, {
    situation: picked.id, selectedMoment: picked.id, strategy: data.selection?.[picked.id]?.strategy,
  }) : `${DAY_CHOOSE_PATH}${suffix}`} replace />;
}

import { ChartNoAxesColumn, CircleCheck, CircleX, Clock } from "lucide-react";
import { useEffect, useRef, useState, type ComponentProps } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import { activeChallengeMoments, getChallenges } from "../lib/challenge-store";
import { dayHabits, getAnswerCounts, isAssessmentComplete, updateHabitAnswer, type HabitId } from "../lib/day-habits";
import { CHECK_HABITS_PATH, CHECK_PATH, CHECK_REFLECTION_PATH, CHOOSE_PATH, DAY_CHOOSE_PATH, DAY_INTRO_PATH, DAY_OVERVIEW_PATH, DAY_QUESTIONS_PATH, HOME_PATH, getCheckClockSuffix, getStepsSuffix } from "../lib/navigation";
import { CheckStepProgress } from "./CheckStepProgress";
import { DayClockLegend, DayHabitClock } from "./DayHabitClock";
import { HabitAnswerButtons, useDayHabits, useDaySuffix } from "./DayHabitControls";
import { Icon } from "./Icon";
import { WorkPage } from "./Onboarding";

const checkSection = { label: "Check", icon: ChartNoAxesColumn };

function useDayAssessmentNavigation() {
  const [params] = useSearchParams();
  const daySuffix = useDaySuffix();
  const fromQuestionnaire = params.get("check") === "1";
  return {
    fromQuestionnaire,
    suffix: fromQuestionnaire ? getCheckClockSuffix(params) : daySuffix,
    checkSuffix: getStepsSuffix(params),
    heading: fromQuestionnaire ? { beforeTitle: <CheckStepProgress step={2} /> } : { section: checkSection },
  };
}

export function DayIntroduction() {
  const { suffix, checkSuffix, fromQuestionnaire, heading } = useDayAssessmentNavigation();
  const navigate = useNavigate();
  const { data: { assessment }, save, feedback } = useDayHabits();
  const back = fromQuestionnaire
    ? { to: `${CHECK_HABITS_PATH}${checkSuffix}`, label: "Terug naar gewoontes" }
    : suffix === "?van=home"
      ? { to: HOME_PATH, label: "Terug naar Home" }
      : { to: `${CHECK_PATH}${suffix}`, label: "Terug naar Check" };

  function start() {
    const now = Date.now();
    if (save((current) => ({
      ...current,
      assessment: current.assessment ?? { answers: {}, position: dayHabits[0].id, startedAt: now, updatedAt: now },
    }))) navigate(`${DAY_QUESTIONS_PATH}${suffix}`);
  }

  return (
    <WorkPage title="24 uur challenge" {...heading} back={back}>
      <div className="day-flow">
        <p className="day-intro-copy">Hoe ziet jouw dag eruit met je telefoon? Van het moment dat je wakker wordt tot je weer gaat slapen. Ontdek welke gewoontes je al hebt en welke je misschien wilt veranderen.</p>
        <DayHabitClock habits={dayHabits} centre={{ icon: Clock, value: String(dayHabits.length), label: "korte vragen" }} />
        <ul className="day-note day-benefits">
          <li><Icon glyph={CircleCheck} size="button" /> Eén vraag per moment</li>
          <li><Icon glyph={CircleCheck} size="button" /> Je antwoorden zie je meteen op je klok</li>
        </ul>
        {feedback}
        {isAssessmentComplete(assessment) ? (
          <Link className="onboarding-action onboarding-primary" to={`${DAY_OVERVIEW_PATH}${suffix}`}>Bekijk jouw dag</Link>
        ) : (
          <button type="button" className="onboarding-action onboarding-primary" onClick={start}>
            {assessment ? "Verdergaan" : "Aan de slag!"}
          </button>
        )}
        {!fromQuestionnaire && <Link className="day-text-action" to={back.to}>Misschien later</Link>}
      </div>
    </WorkPage>
  );
}

export function DayQuestionScreen() {
  const { suffix, heading } = useDayAssessmentNavigation();
  const navigate = useNavigate();
  const { data: { assessment }, save, feedback } = useDayHabits();
  const [fill, setFill] = useState<ComponentProps<typeof DayHabitClock>["fill"]>();
  const index = dayHabits.findIndex(({ id }) => id === assessment?.position);
  const position = index === -1
    ? Math.max(0, dayHabits.findIndex(({ id }) => typeof assessment?.answers[id] !== "boolean"))
    : index;
  const question = dayHabits[position];
  const prompt = useRef<HTMLHeadingElement>(null);
  const previous = useRef(question.id);

  useEffect(() => {
    if (previous.current !== question.id) prompt.current?.focus({ preventScroll: true });
    previous.current = question.id;
  }, [question.id]);

  if (!assessment) return <Navigate to={`${DAY_INTRO_PATH}${suffix}`} replace />;
  const { answers } = assessment;
  const answer = answers[question.id];
  const last = position === dayHabits.length - 1;
  const editing = isAssessmentComplete(assessment);
  const overview = `${DAY_OVERVIEW_PATH}${suffix}`;

  function move(id: HabitId) {
    save((current) => current.assessment ? {
      ...current, assessment: { ...current.assessment, position: id },
    } : current);
  }

  function selectAnswer(value: boolean) {
    if (value === answer) return;
    const saved = save((current) => updateHabitAnswer(current, question.id, value, "questionnaire"));
    if (saved?.assessment) setFill({ id: question.id, before: answer, answer: value });
  }

  function next() {
    if (!last) {
      move(dayHabits[position + 1].id);
      return;
    }
    const now = Date.now();
    const saved = save((current) => {
      if (!current.assessment) return current;
      const unanswered = dayHabits.find(({ id }) => typeof current.assessment?.answers[id] !== "boolean");
      return {
        ...current,
        assessment: unanswered
          ? { ...current.assessment, position: unanswered.id }
          : { ...current.assessment, completedAt: current.assessment.completedAt ?? now },
      };
    });
    if (isAssessmentComplete(saved?.assessment)) navigate(overview);
  }

  const back = position > 0
    ? { onClick: () => move(dayHabits[position - 1].id), label: "Vorige vraag" }
    : { to: editing ? overview : `${DAY_INTRO_PATH}${suffix}`, label: editing ? "Terug naar mijn dag" : "Terug naar uitleg" };

  return (
    <WorkPage title="Doe ik het al?" {...heading} back={back}>
      <div className="day-flow">
        <div className="day-progress" aria-live="polite">
          <strong>Vraag {position + 1} van {dayHabits.length}</strong>
          <span>{getAnswerCounts(answers).answered} beantwoord</span>
        </div>
        <DayHabitClock habits={dayHabits} answers={answers} current={question.id} fill={fill} centre={{
          icon: question.icon, value: `${position + 1} / ${dayHabits.length}`, label: question.clockLabel,
        }} />
        <DayClockLegend />
        <section className="day-note day-question">
          <p className="day-moment with-inline-icon"><Icon glyph={question.icon} size="button" />{question.label}</p>
          <h2 id="day-question" ref={prompt} tabIndex={-1}>{question.question}</h2>
          <HabitAnswerButtons value={answer} onAnswer={selectAnswer} labelledBy="day-question" />
        </section>
        {feedback}
        <button type="button" className="onboarding-action onboarding-primary" disabled={typeof answer !== "boolean"} onClick={next}>
          {last ? "Bekijk mijn dag" : "Volgende"}
        </button>
        {editing && <Link className="day-text-action" to={overview}>Naar mijn dag</Link>}
      </div>
    </WorkPage>
  );
}

export function DayOverview() {
  const { suffix, checkSuffix, fromQuestionnaire, heading } = useDayAssessmentNavigation();
  const navigate = useNavigate();
  const { data: { assessment }, wellbeing, save, feedback } = useDayHabits();
  const active = activeChallengeMoments(getChallenges(wellbeing));
  if (!assessment) return <Navigate to={`${DAY_INTRO_PATH}${suffix}`} replace />;
  if (!isAssessmentComplete(assessment)) return <Navigate to={`${DAY_QUESTIONS_PATH}${suffix}`} replace />;
  const { answers } = assessment;
  const { yes, no } = getAnswerCounts(answers);

  function edit(id: HabitId) {
    if (save((current) => current.assessment ? {
      ...current, assessment: { ...current.assessment, position: id },
    } : current)?.assessment) navigate(`${DAY_QUESTIONS_PATH}${suffix}`);
  }

  return (
    <WorkPage title="Zo ziet jouw dag eruit" {...heading} back={{ to: `${DAY_QUESTIONS_PATH}${suffix}`, label: "Terug naar je antwoorden" }}>
      <div className="day-flow">
        <p className="day-intro-copy">Je hebt nu inzicht in je dagelijkse gewoontes. Ontdek op welke momenten je je aandacht misschien anders wilt besteden.</p>
        <DayHabitClock habits={dayHabits} answers={answers} highlighted={active} highlightLabel="actieve challenge"
          centre={{ icon: Clock, value: `${yes} / ${dayHabits.length}`, label: "Doe ik al" }} />
        <div className="day-answer-counts">
          <p data-status="yes"><Icon glyph={CircleCheck} size="navigation" /><span><strong>{yes} {yes === 1 ? "gewoonte" : "gewoontes"}</strong> Doe ik al</span></p>
          <p data-status="no"><Icon glyph={CircleX} size="navigation" /><span><strong>{no} {no === 1 ? "gewoonte" : "gewoontes"}</strong> Doe ik nog niet</span></p>
        </div>
        <DayClockLegend highlighted={active.length ? "active" : undefined} />
        <details className="day-note day-results">
          <summary>Alle momenten en antwoorden</summary>
          <ul className="day-list">
            {dayHabits.map(({ id, label, icon }) => (
              <li key={id}>
                <button type="button" onClick={() => edit(id)}>
                  <span className="with-inline-icon"><Icon glyph={icon} size="button" />{label}</span>
                  <span className="day-answer-tag" data-status={answers[id] ? "yes" : "no"}>
                    <Icon glyph={answers[id] ? CircleCheck : CircleX} />{answers[id] ? "Ja" : "Nee"}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </details>
        {feedback}
        {fromQuestionnaire ? (
          <>
            <button type="button" className="day-text-action" onClick={() => edit(dayHabits[0].id)}>Antwoorden aanpassen</button>
            <Link className="onboarding-action onboarding-primary" to={`${CHECK_REFLECTION_PATH}${checkSuffix}`}>Verder naar reflectie</Link>
          </>
        ) : (
          <>
            {no === 0 ? (
              <>
                <p className="day-note">Je doet alle gewoontes al. Je kunt verder met je eigen doelen of terug naar je overzicht.</p>
                <Link className="onboarding-action onboarding-primary" to={`${CHOOSE_PATH}${suffix}`}>Bekijk je persoonlijke doelen</Link>
              </>
            ) : (
              <Link className="onboarding-action onboarding-primary" to={`${DAY_CHOOSE_PATH}${suffix}`}>Kies wat je wilt veranderen</Link>
            )}
            <button type="button" className="day-text-action" onClick={() => edit(dayHabits[0].id)}>Antwoorden aanpassen</button>
            <Link className="onboarding-action onboarding-secondary" to={HOME_PATH}>Naar mijn overzicht</Link>
          </>
        )}
      </div>
    </WorkPage>
  );
}

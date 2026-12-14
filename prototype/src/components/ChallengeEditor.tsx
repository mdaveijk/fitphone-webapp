import { Heart } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from "react-router";
import { challengeGoals, getChallenges, goalChallengeContext, saveChallenge, type ChallengeSummary } from "../lib/challenge-store";
import {
  actionSentence, challengeSituations, describeChallenge, getActions, getExtraActions, getSituation, getTiming,
  isValidChallengeConfig, type ChallengeConfig, type SituationId,
} from "../lib/challenges";
import { dayHabits, getStrategy, type HabitId, type StrategyId } from "../lib/day-habits";
import { CHALLENGE_PATH, CHOOSE_PATH, DAY_CHOOSE_PATH, HOME_PATH, challengeReviewPath, chooseGoalPath } from "../lib/navigation";
import { ChallengeOption, ChallengePage, ChallengeSummaryContent, StrategyChoices } from "./ChallengeParts";
import { useDaySuffix } from "./DayHabitControls";
import { Icon } from "./Icon";
import { useWellbeing } from "./useWellbeing";

type Stage = "strategy" | "situation" | "action" | "preview";
type Draft = Omit<ChallengeConfig, "strategy" | "situation" | "actionId"> & {
  strategy?: StrategyId; situation?: SituationId; actionId?: string;
};

function revise(draft: Draft, change: Partial<Draft>, original?: ChallengeConfig): Draft {
  const next = { ...draft, ...change };
  const keepsOriginal = next.actionId === "original" && original?.actionId === "original"
    && next.strategy === original.strategy && next.situation === original.situation;
  if (!keepsOriginal && !getActions(next.strategy, next.situation).some(({ id }) => id === next.actionId)) next.actionId = undefined;
  if (!getTiming(next.situation, next.actionId)?.options.some(({ value }) => value === next.timing)) next.timing = undefined;
  const extras = getExtraActions(next.strategy, next.situation);
  next.extraActions = next.extraActions.filter((id) => extras.some((action) => action.id === id));
  return next;
}

function completeDraft(draft: Draft, originalAction?: string): ChallengeConfig | undefined {
  if (!draft.strategy || !draft.situation || !draft.actionId) return;
  const completed = { ...draft, strategy: draft.strategy, situation: draft.situation, actionId: draft.actionId };
  if (isValidChallengeConfig(completed, originalAction)) return completed;
}

export function ChallengeEditorRoute() {
  const data = useWellbeing();
  const [params] = useSearchParams();
  const { challengeId } = useParams();
  const suffix = useDaySuffix();
  const goals = challengeGoals(data);
  const record = challengeId ? getChallenges(data).find(({ id }) => id === challengeId) : undefined;
  if (challengeId && !record) return <Navigate to={`${CHALLENGE_PATH}${suffix}`} replace />;

  const selectedMoment = dayHabits.find(({ id }) => id === params.get("gekozen"))?.id;
  const goal = goals.find(({ id }) => id === params.get("doel"));
  const context = goalChallengeContext(goal?.categoryId);
  const requestedSituation = getSituation(params.get("moment") ?? undefined)?.id;
  const requestedStrategy = getStrategy(params.get("aanpak") ?? undefined)?.id;
  const initialDraft = record?.config ?? revise({
    strategy: requestedStrategy ?? context.strategy,
    situation: record?.situation ?? requestedSituation ?? context.situation,
    actionId: params.get("actie") ?? context.actionId,
    extraActions: [],
    goalId: goal?.id,
  }, {});
  const exit = record ? { to: challengeReviewPath(record.id, suffix), label: "Terug naar je challenge" }
    : selectedMoment ? { to: `${DAY_CHOOSE_PATH}${suffix}`, label: "Terug naar je momenten" }
      : goal ? (suffix === "?van=home" ? { to: HOME_PATH, label: "Terug naar Home" }
        : { to: `${goal.categoryId ? chooseGoalPath(goal.id) : CHOOSE_PATH}${suffix}`, label: "Terug naar je doel" })
        : requestedSituation && !requestedStrategy && suffix === "?van=home" ? { to: HOME_PATH, label: "Terug naar Home" }
          : { to: `${CHALLENGE_PATH}${suffix}`, label: "Terug naar Challenge" };
  const entry = new URLSearchParams(params);
  entry.delete("stap");
  return <ChallengeEditor key={`${challengeId ?? "new"}:${entry}`} initialDraft={initialDraft} goals={goals}
    record={record} selectedMoment={selectedMoment} suffix={suffix} exit={exit} />;
}

function ChallengeEditor({ initialDraft, goals, record, selectedMoment, suffix, exit }: {
  initialDraft: Draft; goals: ReturnType<typeof challengeGoals>; record?: ChallengeSummary;
  selectedMoment?: HabitId; suffix: string; exit: { to: string; label: string };
}) {
  const [draft, setDraft] = useState(initialDraft);
  const [error, setError] = useState(false);
  const [id] = useState(() => record?.id ?? Array.from(crypto.getRandomValues(new Uint32Array(4)), (word) => word.toString(16).padStart(8, "0")).join(""));
  const [params, setParams] = useSearchParams();
  const navigation = useLocation();
  const navigate = useNavigate();
  const submitted = useRef(false);
  const original = record?.config;
  const originalAction = original?.actionId === "original" ? record?.originalAction : undefined;
  const valid = completeDraft(draft, originalAction);
  const defaultStage = record && completeDraft(initialDraft, originalAction) ? "preview"
    : !initialDraft.strategy ? "strategy" : !initialDraft.situation ? "situation" : "action";
  const stageParam = params.get("stap") ?? defaultStage;
  const stage: Stage = stageParam === "preview" && valid ? "preview"
    : stageParam === "action" && draft.strategy && draft.situation ? "action"
      : stageParam === "situation" && draft.strategy ? "situation" : "strategy";
  const strategy = getStrategy(draft.strategy);
  const moment = getSituation(draft.situation);
  const timing = getTiming(draft.situation, draft.actionId);
  const options = getActions(draft.strategy, draft.situation);
  const extras = getExtraActions(draft.strategy, draft.situation);

  function go(next: Stage, replace = false) {
    const updated = new URLSearchParams(params);
    updated.set("stap", next);
    setParams(updated, { replace, state: replace ? null : { challengeStage: stage } });
  }

  function backTo(fallback?: Stage) {
    if (navigation.state?.challengeStage) return { onClick: () => navigate(-1), label: "Vorige keuze" };
    if (fallback) return { onClick: () => go(fallback, true), label: "Vorige keuze" };
    return exit;
  }

  function update(change: Partial<Draft>) {
    setDraft((current) => revise(current, change, original));
    setError(false);
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!valid || submitted.current) return;
    submitted.current = true;
    try {
      saveChallenge(id, valid, { edit: Boolean(record), selectedMoment });
      navigate(challengeReviewPath(id, suffix), { replace: true, state: { created: !record, updated: Boolean(record) } });
    } catch {
      setError(true);
      submitted.current = false;
    }
  }

  if (stage === "strategy") return (
    <ChallengePage title={moment && moment.id !== "anytime" ? "Hoe wil je dit aanpakken?" : "Wat wil je veranderen?"} back={backTo()}>
      {moment && <div className="challenge-context"><Icon glyph={moment.icon} size="button" /><strong>{moment.label}</strong></div>}
      <p className="challenge-muted">Kies een manier die bij jou past.</p>
      <StrategyChoices onChoose={(strategy) => {
        update({ strategy });
        go(draft.situation ? "action" : "situation");
      }} />
    </ChallengePage>
  );

  if (stage === "situation") return (
    <ChallengePage title="Op welk moment?" back={backTo("strategy")}>
      {strategy && <div className="challenge-context"><Icon glyph={strategy.icon} size="button" /><strong>{strategy.label}</strong></div>}
      <form className="challenge-flow" onSubmit={(event) => {
        event.preventDefault();
        if (moment) go("action");
      }}>
        <fieldset className="challenge-options challenge-moments">
          <legend>Wanneer wil je hiermee aan de slag?</legend>
          {challengeSituations.map(({ id, label, icon }) => (
            <ChallengeOption name="challenge-moment" key={id} value={id} icon={icon} tile={id !== "anytime"}
              checked={draft.situation === id} onChange={(situation) => update({ situation })}>
              <strong>{label}</strong>
            </ChallengeOption>
          ))}
        </fieldset>
        <button className="onboarding-action onboarding-primary" disabled={!moment}>Volgende</button>
      </form>
    </ChallengePage>
  );

  if (stage === "action") return (
    <ChallengePage title="Maak het concreet." back={backTo()}>
      {moment && <div className="challenge-context">
        <Icon glyph={moment.icon} size="button" />
        <div><strong>{moment.label}</strong><small>{strategy?.label}</small></div>
        <button type="button" className="work-text-button" onClick={() => go("situation")}>Wijzig moment</button>
      </div>}
      <form className="challenge-flow" onSubmit={(event) => {
        event.preventDefault();
        if (valid) go("preview");
      }}>
        <fieldset className="challenge-options">
          <legend>Wat wil je gaan doen?</legend>
          {originalAction && original?.strategy === draft.strategy && original?.situation === draft.situation && (
            <ChallengeOption name="challenge-action" value="original" checked={draft.actionId === "original"}
              onChange={(actionId) => update({ actionId })}>{originalAction}</ChallengeOption>
          )}
          {options.map(({ id, label, description }) => (
            <ChallengeOption name="challenge-action" key={id} value={id} checked={draft.actionId === id}
              onChange={(actionId) => update({ actionId })}>
              {label}{description && <small>{description}</small>}
            </ChallengeOption>
          ))}
        </fieldset>
        {timing && (
          <fieldset className="challenge-options challenge-timing">
            <legend>{timing.question}</legend>
            <ChallengeOption name="challenge-timing" value="" checked={draft.timing === undefined} onChange={() => update({ timing: undefined })}>Geen vaste tijd</ChallengeOption>
            {timing.options.map(({ value, label }) => (
              <ChallengeOption name="challenge-timing" key={value} value={value}
                checked={draft.timing === value} onChange={(timing) => update({ timing })}>{label}</ChallengeOption>
            ))}
          </fieldset>
        )}
        <button className="onboarding-action onboarding-primary" disabled={!valid}>Volgende</button>
      </form>
    </ChallengePage>
  );

  if (!valid) return <Navigate to={exit.to} replace />;
  const description = describeChallenge(valid, originalAction);
  const goal = goals.find(({ id }) => id === draft.goalId);
  return (
    <ChallengePage title="Jouw challenge" back={backTo("action")}>
      <form className="challenge-flow" onSubmit={save}>
        <section className="challenge-summary challenge-inset" aria-live="polite">
          <ChallengeSummaryContent {...description} situation={valid.situation} goal={goal?.label} />
        </section>
        {extras.length > 0 && (
          <fieldset className="challenge-options">
            <legend><strong>Wil je dit combineren?</strong><small>Je kunt je challenge uitbreiden met een extra afspraak.</small></legend>
            {extras.map((action) => (
              <ChallengeOption key={action.id} type="checkbox" name="challenge-extra" value={action.id}
                icon={getStrategy(action.strategy)?.icon} checked={draft.extraActions.includes(action.id)}
                onChange={(id) => update({ extraActions: draft.extraActions.includes(id) ? draft.extraActions.filter((item) => item !== id) : [...draft.extraActions, id] })}>
                {actionSentence(action, valid.situation, valid.timing)}
              </ChallengeOption>
            ))}
          </fieldset>
        )}
        {goals.length > 0 && (
          <fieldset className="challenge-options">
            <legend><strong>Waar doe je het voor?</strong><small>Koppel deze challenge aan iets wat jij belangrijk vindt.</small></legend>
            {goals.map(({ id, label }) => (
              <ChallengeOption name="challenge-goal" key={id} value={id} icon={Heart} checked={goal?.id === id}
                onChange={(goalId) => update({ goalId })}>{label}</ChallengeOption>
            ))}
            <ChallengeOption name="challenge-goal" value="" checked={!goal} onChange={() => update({ goalId: undefined })}>Geen doel koppelen</ChallengeOption>
          </fieldset>
        )}
        {error && <p className="work-feedback" role="alert">Opslaan is niet gelukt. Je keuzes zijn behouden.</p>}
        <button className="onboarding-action onboarding-primary" disabled={!valid}>{record ? "Wijzigingen opslaan" : "Challenge aangaan"}</button>
        <button type="button" className="work-text-button" onClick={() => go("strategy")}>Wijzig aanpak</button>
        {record && <Link className="work-text-button" to={exit.to}>Bewerken annuleren</Link>}
      </form>
    </ChallengePage>
  );
}

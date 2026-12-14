import { ChevronRight, Heart } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from "react-router";
import {
  canSuggestIntervention, challengeGoals, getChallenges, goalChallengeContext, interventionResponse, isActiveChallenge,
  recordedChallengeApps, saveChallenge, saveInterventionResponse, type ChallengeSummary,
} from "../lib/challenge-store";
import {
  actionSentence, challengeSituations, describeChallenge, getActions, getExtraActions, getSituation, getTiming,
  isCompatibleSituation, isValidChallengeConfig, type ChallengeConfig, type SituationId,
} from "../lib/challenges";
import { dayHabits, getStrategy, type HabitId, type StrategyId } from "../lib/day-habits";
import { getIntervention, type Intervention } from "../lib/interventions";
import { CHALLENGE_PATH, CHOOSE_PATH, DAY_CHOOSE_PATH, HOME_PATH, challengeReviewPath, chooseGoalPath } from "../lib/navigation";
import type { InterventionResponse, Wellbeing } from "../lib/wellbeing";
import { ChallengeOption, ChallengePage, ChallengeSummaryContent, StrategyChoices } from "./ChallengeParts";
import { useDaySuffix } from "./DayHabitControls";
import { Icon } from "./Icon";
import { InterventionEducation, InterventionOptions } from "./InterventionDetails";
import { useWellbeing } from "./useWellbeing";

type Stage = "strategy" | "situation" | "action" | "catalogue" | "details" | "configure" | "preview";
type Draft = Omit<ChallengeConfig, "strategy" | "situation" | "actionId"> & {
  strategy?: StrategyId; situation?: SituationId; actionId?: string;
};

function revise(draft: Draft, change: Partial<Draft>, original?: ChallengeConfig): Draft {
  const next = { ...draft, ...change };
  const keepsOriginal = next.actionId === "original" && original?.actionId === "original"
    && next.strategy === original.strategy && next.situation === original.situation;
  if (!keepsOriginal && !getActions(next.strategy, next.situation).some(({ id }) => id === next.actionId)) next.actionId = undefined;
  if (!getTiming(next.situation, next.actionId)?.options.some(({ value }) => value === next.timing)) next.timing = undefined;
  const action = getIntervention(next.actionId);
  if (!action?.app) next.appName = undefined;
  if (!action?.dailyLimit) next.dailyMinutes = undefined;
  if (!action?.choice?.options.some(({ id }) => id === next.choiceId)) next.choiceId = undefined;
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
  const suggestedAction = context.actionId && canSuggestIntervention(data,
    getChallenges(data).filter((record) => isActiveChallenge(record)), context.actionId, context.situation) ? context.actionId : undefined;
  const initialDraft = record?.config ?? revise({
    strategy: requestedStrategy ?? context.strategy,
    situation: record?.situation ?? requestedSituation ?? context.situation,
    actionId: params.get("actie") ?? suggestedAction,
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
    data={data} record={record} selectedMoment={selectedMoment} suffix={suffix} exit={exit} />;
}

function ChallengeEditor({ initialDraft, goals, data, record, selectedMoment, suffix, exit }: {
  initialDraft: Draft; goals: ReturnType<typeof challengeGoals>; record?: ChallengeSummary;
  data: Wellbeing; selectedMoment?: HabitId; suffix: string; exit: { to: string; label: string };
}) {
  const [draft, setDraft] = useState(initialDraft);
  const [error, setError] = useState(false);
  const [id] = useState(() => record?.id ?? Array.from(crypto.getRandomValues(new Uint32Array(4)), (word) => word.toString(16).padStart(8, "0")).join(""));
  const [recordedApps] = useState(recordedChallengeApps);
  const [params, setParams] = useSearchParams();
  const navigation = useLocation();
  const navigate = useNavigate();
  const submitted = useRef(false);
  const original = record?.config;
  const originalAction = original?.actionId === "original" ? record?.originalAction : undefined;
  const valid = completeDraft(draft, originalAction);
  const action = getIntervention(draft.actionId);
  const defaultStage = record && completeDraft(initialDraft, originalAction) ? "preview"
    : !initialDraft.strategy ? "strategy" : !initialDraft.situation ? "situation" : "action";
  const stageParam = params.get("stap") ?? defaultStage;
  let stage: Stage = "strategy";
  if (stageParam === "preview" && valid) stage = "preview";
  else if (stageParam === "details" && action) stage = "details";
  else if (stageParam === "catalogue" && draft.strategy) stage = "catalogue";
  else if (stageParam === "configure" && action && draft.situation) stage = "configure";
  else if ((stageParam === "action" || stageParam === "preview") && draft.strategy && draft.situation) stage = "action";
  else if (stageParam === "situation" && draft.strategy) stage = "situation";
  const strategy = getStrategy(draft.strategy);
  const moment = getSituation(draft.situation);
  const timing = getTiming(draft.situation, draft.actionId);
  const options = getActions(draft.strategy, draft.situation);
  const extras = getExtraActions(draft.strategy, draft.situation);

  function go(next: Stage, { replace = false, interventionFirst = false } = {}) {
    const updated = new URLSearchParams(params);
    updated.set("stap", next);
    setParams(updated, { replace, state: replace ? null : { challengeStage: stage, interventionFirst } });
  }

  function backTo(fallback?: Stage) {
    if (navigation.state?.challengeStage) return { onClick: () => navigate(-1), label: "Vorige keuze" };
    if (fallback) return { onClick: () => go(fallback, { replace: true }), label: "Vorige keuze" };
    return exit;
  }

  function update(change: Partial<Draft>) {
    setDraft((current) => revise(current, change, original));
    setError(false);
  }

  function openIntervention(picked: Intervention) {
    const situation = draft.situation && isCompatibleSituation(picked, draft.situation) ? draft.situation
      : picked.situations?.length === 1 ? picked.situations[0] : undefined;
    update({ actionId: picked.id, situation });
    go("details");
  }

  function continueIntervention() {
    if (!moment) go("situation", { interventionFirst: true });
    else if (!valid || timing || action?.app || action?.choice || action?.dailyLimit) go("configure");
    else go("preview");
  }

  function respond(response: InterventionResponse) {
    if (!action) return;
    try {
      saveInterventionResponse(action.id, draft.situation, response);
      navigate(`${CHALLENGE_PATH}${suffix}`, { replace: true, state: { interventionResponse: response } });
    } catch {
      setError(true);
    }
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
      {!navigation.state?.interventionFirst && (
        <button type="button" className="work-text-button" onClick={() => go("catalogue")}>Kies eerst een interventie</button>
      )}
      <form className="challenge-flow" onSubmit={(event) => {
        event.preventDefault();
        if (!moment) return;
        if (navigation.state?.interventionFirst && action) continueIntervention();
        else go("action");
      }}>
        <fieldset className="challenge-options challenge-moments">
          <legend>Wanneer wil je hiermee aan de slag?</legend>
          {challengeSituations.filter(({ id }) =>
            navigation.state?.interventionFirst && action ? isCompatibleSituation(action, id) : getActions(draft.strategy, id).length > 0
          ).map(({ id, label, icon }) => (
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

  if (stage === "catalogue") return (
    <ChallengePage title={strategy?.label ?? "Kies een interventie"} back={backTo("situation")}>
      <ul className="challenge-list">
        {options.map((item) => <li key={item.id}>
          <button type="button" className="challenge-choice" onClick={() => openIntervention(item)}>
            <strong>{item.title}</strong><Icon glyph={ChevronRight} />
          </button>
        </li>)}
      </ul>
    </ChallengePage>
  );

  if (stage === "details" && action) {
    const response = interventionResponse(data, action.id, draft.situation);
    return (
      <ChallengePage key="details" title={action.title} back={backTo("catalogue")}>
        <section className="challenge-summary challenge-inset">
          <p>{action.description ?? `${action.label}.`}</p>
          {moment && moment.id !== "anytime" && <p className="challenge-muted">{moment.label}</p>}
          {response === "check" && <p className="challenge-muted">Je gaf in Check aan dat je dit al doet.</p>}
          {response === "practised" && <p className="challenge-muted">Je gaf eerder aan dat je dit al doet.</p>}
          <InterventionEducation action={action} />
        </section>
        {error && <p className="work-feedback" role="alert">Opslaan is niet gelukt. Probeer het opnieuw.</p>}
        <button type="button" className="onboarding-action onboarding-primary" onClick={continueIntervention}>
          {record ? "Pas mijn challenge aan" : "Dit wil ik gaan doen"}
        </button>
        {!record && <div className="challenge-response-actions">
          <button type="button" className="work-text-button" onClick={() => respond("practised")}>Dit doe ik al</button>
          <button type="button" className="work-text-button" onClick={() => respond("dismissed")}>Niet voor mij</button>
        </div>}
      </ChallengePage>
    );
  }

  if (stage === "action" || stage === "configure") return (
    <ChallengePage key={stage} title={stage === "configure" && action ? action.title : "Maak het concreet."} back={backTo()}>
      {moment && <div className="challenge-context">
        <Icon glyph={moment.icon} size="button" />
        <div><strong>{moment.label}</strong><small>{strategy?.label}</small></div>
        {(stage === "action" || action?.situations?.length !== 1) && (
          <button type="button" className="work-text-button" onClick={() => go("situation")}>Wijzig moment</button>
        )}
      </div>}
      <form className="challenge-flow" onSubmit={(event) => {
        event.preventDefault();
        if (valid) go("preview");
      }}>
        {stage === "action" && <fieldset className="challenge-options">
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
        </fieldset>}
        {action && <>
          {stage === "action" && <button type="button" className="work-text-button" onClick={() => go("details")}>Meer over deze interventie</button>}
          {action.caution && <p className="challenge-caution">{action.caution}</p>}
          <InterventionOptions action={action} values={draft} recorded={recordedApps} onChange={update} />
        </>}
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
          {action?.kind === "setting" && <p className="challenge-muted">Voer deze wijziging zelf uit op je telefoon.</p>}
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

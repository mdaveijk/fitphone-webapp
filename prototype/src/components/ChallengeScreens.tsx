import { ChevronsUpDown, EllipsisVertical, Plus, Sparkles } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from "react-router";
import {
  challengeGoals, challengeSuggestion, getChallenges, isActiveChallenge, legacyChallengeStrategy,
  removeChallenge, reportSettingApplied, type ChallengeSummary,
} from "../lib/challenge-store";
import { getSituation } from "../lib/challenges";
import { getIntervention } from "../lib/interventions";
import { CHALLENGE_PATH, HOME_PATH, WELCOME_PATH, STEPS_PATH, challengeReviewPath, newChallengePath } from "../lib/navigation";
import { ChallengePage, ChallengeSummaryContent, StrategyChoices } from "./ChallengeParts";
import { useDaySuffix } from "./DayHabitControls";
import { Icon } from "./Icon";
import { InterventionEducation } from "./InterventionDetails";
import { SuccessArt } from "./SuccessArt";
import { useWellbeing } from "./useWellbeing";

type GoalChoices = ReturnType<typeof challengeGoals>;

function ChallengeCard({ record, goals, suffix, onRemove }: {
  record: ChallengeSummary; goals: GoalChoices; suffix: string; onRemove: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const review = challengeReviewPath(record.id, suffix);
  return (
    <article className="challenge-summary challenge-card">
      <ChallengeSummaryContent {...record} goal={goals.find(({ id }) => id === record.goalId)?.label} heading="h3" />
      <div className="challenge-menu" data-open={open} onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }} onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          trigger.current?.focus();
        }
      }}>
        <button ref={trigger} type="button" className="challenge-menu-trigger" aria-label={`Beheer ${record.title}`}
          aria-expanded={open} aria-controls={menuId} onClick={() => setOpen(!open)}><Icon glyph={EllipsisVertical} size="button" /></button>
        <div id={menuId} className="challenge-menu-actions" hidden={!open}>
          <Link to={review}>Bekijken</Link>
          <Link to={challengeReviewPath(record.id, suffix, true)}>Bewerken</Link>
          <button type="button" onClick={() => onRemove(record.id)}>Verwijderen</button>
        </div>
      </div>
    </article>
  );
}

export function ChallengeScreen() {
  const data = useWellbeing();
  const suffix = useDaySuffix();
  const { state } = useLocation();
  const [notice, setNotice] = useState(state?.removed ? "Je challenge is verwijderd."
    : state?.interventionResponse === "practised" ? "Je hebt aangegeven dat je dit al doet."
      : state?.interventionResponse === "dismissed" ? "Je hebt deze interventie overgeslagen." : "");
  const [error, setError] = useState(false);
  const noticeRef = useRef<HTMLParagraphElement>(null);
  const records = getChallenges(data);
  const active = records.filter((record) => isActiveChallenge(record));
  const expired = records.filter((record) => !active.includes(record));
  const goals = challengeGoals(data);
  const suggestion = challengeSuggestion(data, active);
  const moment = getSituation(suggestion?.situation);
  const back = suffix === "?van=stappen" ? { to: STEPS_PATH, label: "Terug naar stappen" }
    : suffix === "?van=home" ? { to: HOME_PATH, label: "Terug naar Home" }
      : { to: WELCOME_PATH, label: "Terug naar welkom" };

  useEffect(() => {
    noticeRef.current?.focus();
  }, [notice, records.length]);

  function remove(id: string) {
    if (!window.confirm("Wil je deze challenge verwijderen?")) return;
    try {
      removeChallenge(id);
      setError(false);
      setNotice("Je challenge is verwijderd.");
    } catch {
      setError(true);
    }
  }

  return (
    <ChallengePage title="Challenge" eyebrow="Stap 3 van 4" back={back}>
      <p className="challenge-lead">Maak ruimte voor wat jij belangrijk vindt.</p>
      {notice && <p role="status" className="challenge-notice" ref={noticeRef} tabIndex={-1}>{notice}</p>}
      {error && <p role="alert" className="work-feedback">Verwijderen is niet gelukt. Probeer het opnieuw.</p>}
      {active.length > 0 && (
        <section className="challenge-section" aria-labelledby="challenge-overview-heading">
          <header className="challenge-section-heading">
            <h2 id="challenge-overview-heading" tabIndex={-1}>Mijn challenges</h2>
            <span>{active.length} actief</span>
          </header>
          <ul className="challenge-list">
            {active.slice(0, 3).map((record) => <li key={record.id}><ChallengeCard {...{ record, goals, suffix }} onRemove={remove} /></li>)}
          </ul>
          {active.length > 3 && (
            <details className="challenge-history">
              <summary><span>Bekijk alle {active.length} actieve challenges</span><Icon glyph={ChevronsUpDown} /></summary>
              <ul className="challenge-list">
                {active.slice(3).map((record) => <li key={record.id}><ChallengeCard {...{ record, goals, suffix }} onRemove={remove} /></li>)}
              </ul>
            </details>
          )}
          <Link className="onboarding-action onboarding-secondary" to={newChallengePath(suffix)}>
            <Icon glyph={Plus} size="button" /> Nieuwe challenge
          </Link>
        </section>
      )}
      {suggestion && moment && (
        <section className="challenge-suggestion" aria-labelledby="challenge-suggestion-title">
          <p className="challenge-suggestion-label"><Icon glyph={Sparkles} /> Een suggestie voor jou</p>
          <Icon glyph={moment.icon} size="category" />
          <h2 id="challenge-suggestion-title">{suggestion.title}</h2>
          <p>{suggestion.description}</p>
          <Link className="onboarding-action onboarding-primary" to={newChallengePath(suffix, suggestion)}>Bekijk suggestie</Link>
        </section>
      )}
      <section className="challenge-section" aria-labelledby="challenge-category-heading">
        <div className="challenge-section-heading">
          <h2 id="challenge-category-heading" tabIndex={-1}>{active.length ? "Ontdek andere challenges" : "Wat wil je veranderen?"}</h2>
        </div>
        <p className="challenge-muted">Kies een manier die bij jou past.</p>
        <StrategyChoices to={(strategy) => newChallengePath(suffix, { strategy })} />
      </section>
      {expired.length > 0 && (
        <details className="challenge-history">
          <summary><span>Eerdere challenges</span><Icon glyph={ChevronsUpDown} /></summary>
          <ul className="challenge-list">
            {expired.map((record) => <li key={record.id}><ChallengeCard {...{ record, goals, suffix }} onRemove={remove} /></li>)}
          </ul>
        </details>
      )}
    </ChallengePage>
  );
}

export function ChallengeReview() {
  const data = useWellbeing();
  const suffix = useDaySuffix();
  const { challengeId } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const [error, setError] = useState<string>();
  const record = getChallenges(data).find(({ id }) => id === challengeId);
  const overview = `${CHALLENGE_PATH}${suffix}`;
  if (!record) return <Navigate to={overview} replace />;
  const goal = challengeGoals(data).find(({ id }) => id === record.goalId);
  const summary = <ChallengeSummaryContent {...record} goal={goal?.label} />;
  const action = getIntervention(record.config?.actionId);

  if (state?.created) return (
    <ChallengePage title="Een stap in de goede richting." art={<SuccessArt />}>
      <div className="challenge-success-copy">
        <p>Je hebt gekozen om ruimte te maken voor wat jij belangrijk vindt.</p>
        <p>Je challenge is toegevoegd.</p>
      </div>
      <section className="challenge-summary challenge-inset">{summary}</section>
      <div className="challenge-success-actions">
        <Link className="onboarding-action onboarding-primary" to={overview} replace>Naar mijn challenges</Link>
        <Link className="work-text-button" to={HOME_PATH} replace>Naar home</Link>
      </div>
    </ChallengePage>
  );

  function remove() {
    if (!record || !window.confirm("Wil je deze challenge verwijderen?")) return;
    try {
      removeChallenge(record.id);
      navigate(overview, { replace: true, state: { removed: true } });
    } catch {
      setError("Verwijderen is niet gelukt. Probeer het opnieuw.");
    }
  }

  function reportApplied(applied: boolean) {
    if (!record?.config) return;
    try {
      reportSettingApplied(record.id, record.config, applied);
      setError(undefined);
    } catch {
      setError("Opslaan is niet gelukt. Probeer het opnieuw.");
    }
  }

  return (
    <ChallengePage title="Jouw challenge" back={{ to: overview, label: "Naar mijn challenges" }}>
      {state?.updated && <p role="status" className="challenge-notice">Je wijzigingen zijn opgeslagen.</p>}
      <section className="challenge-summary challenge-inset">
        {summary}
        {record.endsAt !== undefined && <p className="challenge-muted">{isActiveChallenge(record) ? "24-uurschallenge loopt" : "De 24 uur zijn voorbij"}</p>}
      </section>
      {action && (action.kind === "setting" || action.kind === "experiment") && (
        <section className="challenge-flow">
          {action.kind === "setting" && (
            <div className="challenge-summary challenge-inset">
              <p>Voer deze wijziging zelf uit op je telefoon.</p>
              <p role="status">{record.settingAppliedAt === undefined
                ? "Je hebt een voornemen opgeslagen." : "Je hebt aangegeven dat je de wijziging hebt uitgevoerd."}</p>
              <button type="button" className="work-text-button" onClick={() => reportApplied(record.settingAppliedAt === undefined)}>
                {record.settingAppliedAt === undefined ? "Ik heb de wijziging uitgevoerd" : "Bevestiging intrekken"}
              </button>
            </div>
          )}
          <InterventionEducation action={action} />
        </section>
      )}
      {error && <p className="work-feedback" role="alert">{error}</p>}
      <Link className="onboarding-action onboarding-secondary" to={challengeReviewPath(record.id, suffix, true)}>Challenge bewerken</Link>
      <button type="button" className="work-text-button" onClick={remove}>Challenge verwijderen</button>
    </ChallengePage>
  );
}

export function LegacyCategoryChallenge() {
  const suffix = useDaySuffix();
  const [params] = useSearchParams();
  const strategy = legacyChallengeStrategy(Number(params.get("categorie") ?? "NaN"));
  return <Navigate to={newChallengePath(suffix, { strategy })} replace />;
}

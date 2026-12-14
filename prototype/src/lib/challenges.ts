import { Clock, Dumbbell, GraduationCap, Hourglass, Users } from "lucide-react";
import { MAX_APP_NAME } from "./check";
import { dayHabits, type HabitId, type StrategyId } from "./day-habits";
import { getIntervention, interventions, type Intervention } from "./interventions";

type StandaloneSituation = "exercise" | "social" | "class" | "in-between" | "anytime";
export type SituationId = HabitId | StandaloneSituation;
type Timing = 15 | 30 | 60 | 120 | "session" | "focus";
type Situation = { id: SituationId; label: string; phrase: string; icon: typeof Clock };

const momentPhrases: Record<HabitId, string> = {
  waking_up: "bij het opstaan",
  breakfast: "tijdens het ontbijt",
  studying: "tijdens het studeren of werken",
  lunch: "tijdens de lunch",
  leisure: "in mijn vrije tijd",
  dinner: "tijdens het avondeten",
  bedtime: "voor het slapengaan",
  sleeping: "tijdens het slapen",
};

export const challengeSituations: readonly Situation[] = [
  ...dayHabits.map(({ id, label, icon }) => ({ id, label, icon, phrase: momentPhrases[id] })),
  { id: "exercise", label: "Tijdens het sporten", phrase: "tijdens het sporten", icon: Dumbbell },
  { id: "social", label: "Tijdens sociale activiteiten", phrase: "tijdens sociale activiteiten", icon: Users },
  { id: "class", label: "Tijdens de les", phrase: "tijdens de les", icon: GraduationCap },
  { id: "in-between", label: "Tijdens korte wachtmomenten", phrase: "tijdens korte wachtmomenten", icon: Hourglass },
  { id: "anytime", label: "Niet gebonden aan een moment", phrase: "", icon: Clock },
];

export function getSituation(id?: string) {
  return challengeSituations.find((situation) => situation.id === id);
}

export function getActions(strategy?: StrategyId, situation?: SituationId) {
  return interventions.filter((action) => action.strategy === strategy && isCompatibleSituation(action, situation));
}

export function isCompatibleSituation(action: Intervention, situation?: SituationId) {
  return !situation || !action.situations || action.situations.includes(situation);
}

export const dailyLimitOptions = [15, 30, 45, 60, 90, 120];

type InterventionConfig = {
  appName?: string;
  dailyMinutes?: number;
  choiceId?: string;
};

export type ChallengeConfig = InterventionConfig & {
  strategy: StrategyId;
  situation: SituationId;
  actionId: string;
  timing?: Timing;
  extraActions: string[];
  goalId?: string;
};
export type PersonalChallenge = ChallengeConfig & {
  id: string;
  createdAt: number;
  status: "active";
  endsAt?: number;
  originalAction?: string;
  settingAppliedAt?: number;
};

const minuteOptions = [{ value: 15, label: "15 minuten", phrase: "15 minuten" },
  { value: 30, label: "30 minuten", phrase: "30 minuten" },
  { value: 60, label: "1 uur", phrase: "één uur" },
  { value: 120, label: "2 uur", phrase: "twee uur" }] as const;

export function getTiming(situation?: SituationId, actionId?: string): {
  question: string;
  options: readonly { value: Timing; label: string; phrase: string }[];
} | undefined {
  if (!getIntervention(actionId)?.timed) return;
  if (situation === "bedtime") return { question: "Hoelang voor het slapengaan?", options: minuteOptions };
  if (situation === "waking_up") return { question: "Hoelang na het opstaan?", options: minuteOptions.slice(0, 3) };
  if (situation === "studying") return {
    question: "Wil je een concentratiemoment afspreken?",
    options: [
      { value: "session", label: "Tijdens een studie- of werksessie", phrase: "tijdens een studie- of werksessie" },
      { value: "focus", label: "Tijdens een afgesproken concentratieperiode", phrase: "tijdens een afgesproken concentratieperiode" },
    ],
  };
}

export function getExtraActions(strategy?: StrategyId, situation?: SituationId) {
  if (!situation || situation === "anytime") return [];
  const together = situation === "studying" ? "focus-together" : "phone-free-together";
  return (["away", "settings", "together"] as const).filter((id) => id !== strategy).flatMap((id) => {
    if (id === "away" && strategy === "together") return [];
    const options = getActions(id, situation).filter((action) => !action.choice && !action.app);
    const preferred = id === "away" ? "put-away" : id === "settings" ? "notifications-off" : together;
    return (options.find((action) => action.id === preferred) ?? options[0]) ?? [];
  });
}

export function actionSentence(action: Intervention, situation: SituationId, timing?: Timing, config: InterventionConfig = {}) {
  const phrase = getTiming(situation, action.id)?.options.find(({ value }) => value === timing)?.phrase;
  let moment = getSituation(situation)?.phrase ?? "";
  if (phrase) {
    moment = situation === "bedtime" ? `${phrase} voor het slapengaan`
      : situation === "waking_up" ? `tot ${phrase} na het opstaan` : phrase;
  }
  const choice = action.choice?.options.find(({ id }) => id === config.choiceId)?.phrase;
  return action.sentence(moment, situation, { appName: config.appName, dailyMinutes: config.dailyMinutes, choice });
}

export function describeChallenge(challenge: ChallengeConfig, originalAction?: string) {
  const { strategy, situation, actionId, timing, extraActions } = challenge;
  const action = getActions(strategy, situation).find(({ id }) => id === actionId);
  const title = situation === "bedtime" && strategy === "away" && action
    ? "Een telefoonvrije avond"
    : situation === "studying" && action
      ? "Studeren of werken met aandacht"
      : action?.title ?? (situation === "anytime" ? "Mijn 24-uurschallenge" : getSituation(situation)?.label ?? "Mijn eerdere challenge");
  const extras = getExtraActions(strategy, situation).filter(({ id }) => extraActions.includes(id));
  return {
    title,
    strategies: [strategy, ...extras.map((extra) => extra.strategy)],
    commitments: [
      action ? actionSentence(action, situation, timing, challenge) : originalAction ?? "",
      ...extras.map((extra) => actionSentence(extra, situation, timing)),
    ].filter(Boolean),
  };
}

export function isValidChallengeConfig(config: ChallengeConfig, originalAction?: string, allowEarlierRecord = false) {
  const { strategy, situation, actionId, timing, extraActions, appName, dailyMinutes, choiceId } = config;
  const action = getActions(strategy, situation).find(({ id }) => id === actionId);
  const earlierAppLimit = allowEarlierRecord && actionId === "app-limit" && appName === undefined && dailyMinutes === undefined;
  return Boolean(getSituation(situation) && (action
    || (actionId === "original" && originalAction && ["away", "settings", "together"].some((id) => id === strategy))
  ))
    && (timing === undefined || Boolean(getTiming(situation, actionId)?.options.some(({ value }) => value === timing)))
    && (appName === undefined ? action?.app !== "required" || earlierAppLimit
      : Boolean(action?.app && typeof appName === "string" && appName.length > 0 && appName.length <= MAX_APP_NAME && appName === appName.trim()))
    && (action?.dailyLimit ? earlierAppLimit || (dailyMinutes !== undefined && dailyLimitOptions.includes(dailyMinutes)) : dailyMinutes === undefined)
    && (action?.choice ? action.choice.options.some(({ id }) => id === choiceId) : choiceId === undefined)
    && new Set(extraActions).size === extraActions.length
    && extraActions.every((id) => getExtraActions(strategy, situation).some((action) => action.id === id));
}

export function isPersonalChallenge(value: unknown): value is PersonalChallenge {
  if (!value || typeof value !== "object") return false;
  const entry = value as PersonalChallenge;
  return typeof entry.id === "string" && entry.id.length > 0
    && typeof entry.createdAt === "number" && Number.isFinite(entry.createdAt)
    && entry.status === "active"
    && (entry.endsAt === undefined || (typeof entry.endsAt === "number" && Number.isFinite(entry.endsAt)))
    && (entry.goalId === undefined || typeof entry.goalId === "string")
    && (entry.originalAction === undefined || typeof entry.originalAction === "string")
    && (entry.settingAppliedAt === undefined || (getIntervention(entry.actionId)?.kind === "setting"
      && typeof entry.settingAppliedAt === "number" && Number.isFinite(entry.settingAppliedAt)))
    && Array.isArray(entry.extraActions) && entry.extraActions.every((id) => typeof id === "string")
    && isValidChallengeConfig(entry, entry.originalAction, true);
}

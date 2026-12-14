import { Clock, Dumbbell, Users } from "lucide-react";
import { dayHabits, type HabitId, type StrategyId } from "./day-habits";

type StandaloneSituation = "exercise" | "social" | "anytime";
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
  { id: "anytime", label: "Niet gebonden aan een moment", phrase: "", icon: Clock },
];

export function getSituation(id?: string) {
  return challengeSituations.find((situation) => situation.id === id);
}

type Action = {
  id: string;
  strategy: StrategyId;
  label: string;
  title: string;
  sentence: (moment: string, situation: SituationId) => string;
  situations?: readonly SituationId[];
  description?: string;
  timed?: boolean;
};

const dailySituations: readonly SituationId[] = ["waking_up", "breakfast", "studying", "lunch", "leisure", "dinner", "bedtime", "sleeping", "exercise", "social"];
const mealSituations = ["breakfast", "lunch", "dinner"] as const;
const temporarySettings = [...dailySituations.filter((id) => id !== "sleeping"), "anytime"] as const;

function contextual(label: string) {
  return (moment: string) => moment ? `${label} ${moment}.` : `${label}.`;
}

const actions: readonly Action[] = [
  {
    id: "put-away", strategy: "away", label: "Ik leg mijn telefoon weg", title: "Mijn telefoon wegleggen", timed: true,
    sentence: (moment, situation) => situation === "bedtime"
      ? `Ik leg mijn telefoon ${moment} weg.`
      : contextual("Ik leg mijn telefoon weg")(moment),
  },
  {
    id: "out-of-sight", strategy: "away", label: "Ik leg mijn telefoon uit het zicht", title: "Mijn telefoon uit het zicht", timed: true,
    sentence: contextual("Ik leg mijn telefoon uit het zicht"),
  },
  {
    id: "other-room", strategy: "away", label: "Ik laat mijn telefoon in een andere ruimte", title: "Mijn telefoon in een andere ruimte", timed: true,
    sentence: contextual("Ik laat mijn telefoon in een andere ruimte"),
  },
  {
    id: "in-bag", strategy: "away", label: "Ik leg mijn telefoon in mijn tas", title: "Mijn telefoon in mijn tas", timed: true,
    sentence: contextual("Ik leg mijn telefoon in mijn tas"), situations: ["breakfast", "studying", "lunch", "leisure", "dinner", "exercise", "social"],
  },
  {
    id: "face-down", strategy: "away", label: "Ik leg mijn telefoon met het scherm naar beneden", title: "Mijn scherm naar beneden", timed: true,
    sentence: contextual("Ik leg mijn telefoon met het scherm naar beneden"), situations: ["studying", ...mealSituations, "social"],
  },
  {
    id: "notifications-off", strategy: "settings", label: "Ik schakel mijn meldingen uit", title: "Meldingen uitschakelen", timed: true,
    sentence: (moment, situation) => situation === "bedtime"
      ? `Ik schakel mijn meldingen ${moment} uit.`
      : contextual("Ik schakel mijn meldingen uit")(moment),
    situations: temporarySettings,
  },
  {
    id: "do-not-disturb", strategy: "settings", label: "Ik zet ‘Niet storen’ aan", title: "Niet storen inschakelen", timed: true,
    sentence: (moment) => moment ? `Ik zet ${moment} ‘Niet storen’ aan.` : "Ik zet ‘Niet storen’ aan.",
    description: "Kies zelf welke meldingen je nog wilt ontvangen.",
  },
  {
    id: "silent", strategy: "settings", label: "Ik zet mijn beltoon uit", title: "Mijn beltoon uitschakelen", timed: true,
    sentence: contextual("Ik zet mijn beltoon uit"), situations: ["breakfast", "lunch", "dinner", "leisure", "exercise", "social", "sleeping", "anytime"],
  },
  {
    id: "app-limit", strategy: "settings", label: "Ik stel tijdslimieten in voor apps", title: "Tijdslimieten voor apps",
    sentence: contextual("Ik stel tijdslimieten in voor apps"), situations: ["anytime"],
  },
  {
    id: "app-notifications", strategy: "settings", label: "Ik schakel meldingen van specifieke apps uit", title: "Meldingen per app aanpassen",
    sentence: contextual("Ik schakel meldingen van specifieke apps uit"), situations: ["anytime"],
  },
  {
    id: "greyscale", strategy: "settings", label: "Ik zet mijn telefoon in grijstinten", title: "Mijn scherm in grijstinten",
    sentence: contextual("Ik zet mijn telefoon in grijstinten"), situations: ["anytime"],
  },
  {
    id: "app-access", strategy: "settings", label: "Ik verplaats een afleidende app van mijn beginscherm", title: "Een afleidende app verplaatsen",
    sentence: contextual("Ik verplaats een afleidende app van mijn beginscherm"), situations: ["anytime"],
  },
  {
    id: "delete-app", strategy: "settings", label: "Ik verwijder een afleidende app", title: "Een afleidende app verwijderen",
    sentence: contextual("Ik verwijder een afleidende app"), situations: ["anytime"],
  },
  {
    id: "phone-free-together", strategy: "together", label: "Ik spreek samen een telefoonvrij moment af", title: "Samen een telefoonvrij moment",
    sentence: (moment, situation) => mealSituations.some((id) => id === situation)
      ? `Ik spreek met iemand een telefoonvrij moment af ${moment}.`
      : moment ? `Ik spreek met iemand af om ${moment} zonder telefoon te zijn.` : "Ik spreek met iemand een telefoonvrij moment af.",
    situations: dailySituations.filter((id) => id !== "sleeping"),
  },
  {
    id: "put-away-together", strategy: "together", label: "Ik leg samen met iemand mijn telefoon weg", title: "Samen onze telefoons wegleggen",
    sentence: (moment, situation) => situation === "sleeping"
      ? "Ik spreek met iemand af om onze telefoons buiten de slaapkamer te laten."
      : `Ik spreek met iemand af om ${moment} onze telefoons weg te leggen.`,
    situations: dailySituations,
  },
  {
    id: "focus-together", strategy: "together", label: "Ik spreek met iemand af om zonder telefoon te studeren of werken",
    title: "Samen met aandacht", sentence: () => "Ik spreek met iemand af om zonder afleiding van onze telefoons te studeren of werken.",
    situations: ["studying"],
  },
  {
    id: "support", strategy: "together", label: "Ik spreek met iemand af om elkaar te ondersteunen", title: "Elkaar ondersteunen",
    sentence: contextual("Ik spreek met iemand af om elkaar te ondersteunen bij onze smartphonegewoontes"), situations: ["anytime"],
  },
  {
    id: "talk", strategy: "together", label: "Ik bespreek mijn smartphonegewoontes met iemand", title: "Mijn smartphonegewoontes bespreken",
    sentence: contextual("Ik bespreek mijn smartphonegewoontes met iemand"), situations: ["anytime"],
  },
];

export function getActions(strategy?: StrategyId, situation?: SituationId) {
  return actions.filter((action) => action.strategy === strategy && situation
    && (!action.situations || action.situations.includes(situation)));
}

export type ChallengeConfig = {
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
};

const minuteOptions = [{ value: 15, label: "15 minuten", phrase: "15 minuten" },
  { value: 30, label: "30 minuten", phrase: "30 minuten" },
  { value: 60, label: "1 uur", phrase: "één uur" },
  { value: 120, label: "2 uur", phrase: "twee uur" }] as const;

export function getTiming(situation?: SituationId, actionId?: string): {
  question: string;
  options: readonly { value: Timing; label: string; phrase: string }[];
} | undefined {
  if (!actions.find((action) => action.id === actionId)?.timed) return;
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
    const options = getActions(id, situation);
    const preferred = id === "away" ? "put-away" : id === "settings" ? "notifications-off" : together;
    return (options.find((action) => action.id === preferred) ?? options[0]) ?? [];
  });
}

export function actionSentence(action: Action, situation: SituationId, timing?: Timing) {
  const phrase = getTiming(situation, action.id)?.options.find(({ value }) => value === timing)?.phrase;
  let moment = getSituation(situation)?.phrase ?? "";
  if (phrase) {
    moment = situation === "bedtime" ? `${phrase} voor het slapengaan`
      : situation === "waking_up" ? `tot ${phrase} na het opstaan` : phrase;
  }
  return action.sentence(moment, situation);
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
      action ? actionSentence(action, situation, timing) : originalAction ?? "",
      ...extras.map((extra) => actionSentence(extra, situation, timing)),
    ].filter(Boolean),
  };
}

export function isValidChallengeConfig(config: ChallengeConfig, originalAction?: string) {
  const { strategy, situation, actionId, timing, extraActions } = config;
  return Boolean(getSituation(situation) && (
    getActions(strategy, situation).some(({ id }) => id === actionId)
    || (actionId === "original" && originalAction && ["away", "settings", "together"].some((id) => id === strategy))
  ))
    && (timing === undefined || Boolean(getTiming(situation, actionId)?.options.some(({ value }) => value === timing)))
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
    && Array.isArray(entry.extraActions) && entry.extraActions.every((id) => typeof id === "string")
    && isValidChallengeConfig(entry, entry.originalAction);
}

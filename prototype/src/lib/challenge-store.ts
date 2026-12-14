import { describeChallenge, isCompatibleSituation, isValidChallengeConfig, type ChallengeConfig, type SituationId } from "./challenges";
import { appNameKey, MAX_APP_NAME } from "./check";
import { dayHabits, getChallengeAction, type HabitId, type StrategyId } from "./day-habits";
import { getIntervention } from "./interventions";
import { getGoalActivity, goalStatement } from "./personal-goals";
import { loadMeasurements } from "./storage";
import { getLegacyGoals, saveWellbeing, type InterventionResponse, type Wellbeing } from "./wellbeing";

const legacyCategories = [
  { text: "Zet niet-essentiële meldingen uit", strategy: "settings" },
  { text: "Verplaats je meest afleidende app van je beginscherm", strategy: "settings" },
  { text: "Leg je telefoon uit het zicht", strategy: "away" },
  { text: "Laad je telefoon buiten je slaapkamer op", strategy: "away" },
  { text: "Begin je ochtend zonder je telefoon", strategy: "away" },
  { text: "Spreek met iemand een telefoonvrij moment af", strategy: "together" },
] as const;

export function legacyChallengeStrategy(index: number) {
  return legacyCategories[index]?.strategy;
}

export function challengeGoals(data: Wellbeing) {
  return [
    ...(data.personalGoals ?? []).map((goal) => {
      const entry = getGoalActivity(goal.categoryId, goal.activityId);
      return {
        id: goal.id, categoryId: goal.categoryId,
        label: entry ? goalStatement(entry.activity, goal.answers) ?? entry.activity.label : "Opgeslagen doel",
      };
    }),
    ...getLegacyGoals(data).map((label) => ({ id: `legacy:${label}`, categoryId: undefined, label })),
  ];
}

export type ChallengeSummary = {
  id: string;
  title: string;
  strategies: StrategyId[];
  commitments: string[];
  situation: SituationId;
  createdAt: number;
  endsAt?: number;
  goalId?: string;
  config?: ChallengeConfig;
  originalAction?: string;
  settingAppliedAt?: number;
  legacy?: "daily" | HabitId;
};

export function getChallenges(data: Wellbeing): ChallengeSummary[] {
  const records = (data.personalChallenges ?? []).map((challenge): ChallengeSummary => ({
    ...challenge, ...describeChallenge(challenge, challenge.originalAction), config: challenge,
  }));
  const daily = data.challenge;
  if (daily) {
    const strategy = legacyCategories.find(({ text }) => text === daily.action)?.strategy;
    records.push({
      id: "legacy-daily", title: "Mijn 24-uurschallenge", strategies: strategy ? [strategy] : [],
      commitments: [daily.action], situation: "anytime", originalAction: daily.action,
      createdAt: daily.endsAt - 24 * 60 * 60 * 1000, endsAt: daily.endsAt, legacy: "daily",
      config: strategy ? { strategy, situation: "anytime", actionId: "original", extraActions: [] } : undefined,
    });
  }
  for (const habit of dayHabits) {
    const record = data.dayHabits?.active?.[habit.id];
    if (!record) continue;
    const { strategy, startedAt } = record;
    const sentence = getChallengeAction(habit, strategy);
    records.push({
      id: `legacy-${habit.id}`, title: habit.label, strategies: [strategy], commitments: [sentence],
      situation: habit.id, originalAction: sentence, createdAt: startedAt, legacy: habit.id,
      config: { strategy, situation: habit.id, actionId: "original", extraActions: [] },
    });
  }
  return records.sort((a, b) => b.createdAt - a.createdAt);
}

export function isActiveChallenge(record: ChallengeSummary, now = Date.now()) {
  return record.endsAt === undefined || record.endsAt > now;
}

export function activeChallengeMoments(records: readonly ChallengeSummary[]) {
  return dayHabits.filter(({ id }) => records.some((record) => record.situation === id && isActiveChallenge(record)))
    .map(({ id }) => id);
}

function withoutLegacy(data: Wellbeing, legacy?: ChallengeSummary["legacy"]): Partial<Wellbeing> {
  if (!legacy) return {};
  if (legacy === "daily") return { challenge: null };
  const active = { ...data.dayHabits?.active };
  delete active[legacy];
  return { dayHabits: { ...data.dayHabits, active } };
}

function samePrimaryAction(previous: ChallengeConfig | undefined, config: ChallengeConfig) {
  return previous?.actionId === config.actionId && previous.situation === config.situation
    && previous.appName === config.appName && previous.dailyMinutes === config.dailyMinutes
    && previous.timing === config.timing && previous.choiceId === config.choiceId;
}

export function saveChallenge(id: string, config: ChallengeConfig, options: { edit?: boolean; selectedMoment?: HabitId } = {}) {
  return saveWellbeing((data) => {
    const previous = getChallenges(data).find((record) => record.id === id);
    if (options.edit && !previous) throw new Error("Deze challenge is niet meer beschikbaar.");
    if (!options.edit && previous) return {};
    const originalAction = config.actionId === "original" && previous?.config?.actionId === "original"
      ? previous.originalAction : undefined;
    if (!isValidChallengeConfig(config, originalAction)) throw new Error("Deze challenge is onvolledig.");
    const goalId = challengeGoals(data).some((goal) => goal.id === config.goalId) ? config.goalId : undefined;
    const update = withoutLegacy(data, previous?.legacy);
    if (options.selectedMoment === config.situation && data.dayHabits?.selection?.[options.selectedMoment]) {
      const selection = { ...data.dayHabits.selection };
      delete selection[options.selectedMoment];
      update.dayHabits = { ...(update.dayHabits ?? data.dayHabits), selection };
    }
    return {
      ...update,
      personalChallenges: [
        ...(data.personalChallenges ?? []).filter((entry) => entry.id !== id),
        {
          ...config, id, goalId, originalAction, status: "active",
          createdAt: previous?.createdAt ?? Date.now(), endsAt: previous?.endsAt,
          settingAppliedAt: samePrimaryAction(previous?.config, config) ? previous?.settingAppliedAt : undefined,
        },
      ],
    };
  });
}

export function removeChallenge(id: string) {
  return saveWellbeing((data) => {
    const record = getChallenges(data).find((item) => item.id === id);
    return {
      ...withoutLegacy(data, record?.legacy),
      personalChallenges: data.personalChallenges?.filter((item) => item.id !== id),
    };
  });
}

export function reportSettingApplied(id: string, config: ChallengeConfig, applied: boolean) {
  return saveWellbeing((data) => {
    const record = data.personalChallenges?.find((challenge) => challenge.id === id);
    if (!record || getIntervention(record.actionId)?.kind !== "setting" || !samePrimaryAction(record, config)) {
      throw new Error("Deze instelling is niet meer beschikbaar.");
    }
    return {
      personalChallenges: data.personalChallenges?.map((challenge) => challenge.id === id
        ? { ...challenge, settingAppliedAt: applied ? challenge.settingAppliedAt ?? Date.now() : undefined } : challenge),
    };
  });
}

function responseKey(actionId: string, situation?: SituationId) {
  return `${actionId}:${situation ?? "general"}`;
}

export function interventionResponse(data: Wellbeing, actionId: string, situation?: SituationId) {
  const responses = data.interventionResponses;
  const saved = responses?.[responseKey(actionId, situation)] ?? responses?.[responseKey(actionId)];
  if (saved) return saved;
  if (actionId === "put-away" && situation === "bedtime" && data.dayHabits?.assessment?.answers.bedtime === true) return "check";
}

export function saveInterventionResponse(actionId: string, situation: SituationId | undefined, response: InterventionResponse) {
  const action = getIntervention(actionId);
  if (!action || !isCompatibleSituation(action, situation)) throw new Error("Deze interventie is niet beschikbaar.");
  return saveWellbeing((data) => ({
    interventionResponses: { ...data.interventionResponses, [responseKey(actionId, situation)]: response },
  }));
}

export function canSuggestIntervention(data: Wellbeing, active: readonly ChallengeSummary[], actionId: string, situation?: SituationId) {
  const action = getIntervention(actionId);
  return Boolean(action) && !interventionResponse(data, actionId, situation)
    && !active.some((record) => record.situation === situation && (
      record.config?.actionId === actionId || record.config?.extraActions.includes(actionId)
      || (record.legacy && action && record.strategies.includes(action.strategy))
    ));
}

export function recordedChallengeApps() {
  try {
    const names = new Map<string, string>();
    for (const measurement of loadMeasurements()) {
      for (const value of measurement.topApps ?? measurement.apps.map(({ name }) => name)) {
        const name = value.trim();
        const key = appNameKey(name);
        if (key && name.length <= MAX_APP_NAME && !names.has(key)) names.set(key, name);
        if (names.size >= 15) return Array.from(names.values());
      }
    }
    return Array.from(names.values());
  } catch {
    return [];
  }
}

export function challengeSuggestion(data: Wellbeing, active: readonly ChallengeSummary[]) {
  const preferred = [
    ["bedtime", "put-away"], ["studying", "notifications-off"], ["breakfast", "breakfast-before-phone"],
    ["waking_up", "put-away"], ["lunch", "put-away"], ["dinner", "put-away"],
    ["leisure", "leave-phone-in-between"], ["sleeping", "phone-outside-bedroom"],
  ] as const;
  for (const [situation, actionId] of preferred) {
    if (data.dayHabits?.assessment?.answers[situation] !== false
      || active.some((record) => record.situation === situation)
      || !canSuggestIntervention(data, active, actionId, situation)) continue;
    const action = getIntervention(actionId);
    if (!action) continue;
    return {
      situation, strategy: action.strategy, actionId,
      title: describeChallenge({ strategy: action.strategy, situation, actionId, extraActions: [] }).title,
      description: situation === "bedtime"
        ? "Je gaf in Check aan dat je je telefoon geen uur voor het slapengaan weglegt. Wil je hier iets in veranderen?"
        : "Dit moment komt uit jouw Check. Wil je hier iets veranderen aan je smartphonegebruik?",
    };
  }
}

export function goalChallengeContext(categoryId?: string): { situation?: SituationId; strategy?: StrategyId; actionId?: string } {
  switch (categoryId) {
    case "studie":
    case "werk":
      return { situation: "studying", strategy: "settings", actionId: "notifications-off" };
    case "slaap":
      return { situation: "bedtime", strategy: "away", actionId: "put-away" };
    case "sport":
      return { situation: "exercise" };
    case "vrienden":
    case "familie":
      return { situation: "social" };
    default:
      return {};
  }
}

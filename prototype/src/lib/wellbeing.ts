import { isPersonalChallenge, type PersonalChallenge } from "./challenges";
import { isDayHabits, type DayHabits } from "./day-habits";
import { isJournalEntry, type JournalEntry } from "./journal";
import { getGoalActivity, goalStatement, isPersonalGoal, type GoalAnswers, type PersonalGoal } from "./personal-goals";
import { isValidDate, localDate } from "./validation";

export type LegacyJournalEntry = { challenges?: number; mood?: number; screenUse?: number; goals?: number };
export type Reflection = { learned: string; helped: string; next: string };
export type InterventionResponse = "practised" | "dismissed";
export type Wellbeing = {
  goals?: string[];
  customGoals?: string[];
  personalGoals?: PersonalGoal[];
  challenge?: { action: string; endsAt: number } | null;
  personalChallenges?: PersonalChallenge[];
  interventionResponses?: Record<string, InterventionResponse>;
  journal?: Record<string, LegacyJournalEntry>;
  dailyJournal?: Record<string, JournalEntry>;
  reflections?: Record<string, Reflection>;
  dayHabits?: DayHabits;
};

export const WELLBEING_KEY = "fitphone.wellbeing.v1";
export const WELLBEING_CHANGE = "fitphone:wellbeing-change";

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isWellbeing(value: unknown): value is Wellbeing {
  if (!isRecord(value)) return false;
  const { goals, customGoals, personalGoals, challenge, personalChallenges, interventionResponses, journal, dailyJournal, reflections, dayHabits } = value;
  return (goals === undefined || (Array.isArray(goals) && goals.every((goal) => typeof goal === "string")))
    && (customGoals === undefined || (Array.isArray(customGoals) && customGoals.every((goal) => typeof goal === "string")))
    && (personalGoals === undefined || (Array.isArray(personalGoals) && personalGoals.every(isPersonalGoal)))
    && (challenge == null || (isRecord(challenge) && typeof challenge.action === "string" && typeof challenge.endsAt === "number"))
    && (personalChallenges === undefined || (Array.isArray(personalChallenges) && personalChallenges.every(isPersonalChallenge)))
    && (interventionResponses === undefined || (isRecord(interventionResponses) && Object.values(interventionResponses).every((response) =>
      response === "practised" || response === "dismissed")))
    && (dayHabits === undefined || isDayHabits(dayHabits))
    && (journal === undefined || (isRecord(journal) && Object.values(journal).every((entry) => isRecord(entry))))
    && (dailyJournal === undefined || (isRecord(dailyJournal) && Object.entries(dailyJournal).every(([date, entry]) =>
      isValidDate(date) && isJournalEntry(entry),
    )))
    && (reflections === undefined || (isRecord(reflections) && Object.values(reflections).every((entry) =>
      isRecord(entry) && [entry.learned, entry.helped, entry.next].every((field) => typeof field === "string"),
    )));
}

function readWellbeing(): Wellbeing {
  const raw = localStorage.getItem(WELLBEING_KEY);
  if (raw === null) return {};
  const data: unknown = JSON.parse(raw);
  if (!isWellbeing(data)) {
    throw new Error("Je opgeslagen gegevens konden niet worden gelezen.");
  }
  return data;
}

export function getWellbeing(): Wellbeing {
  try { return readWellbeing(); } catch { return {}; }
}

export function saveWellbeing(update: (current: Wellbeing) => Partial<Wellbeing>) {
  const current = readWellbeing();
  const saved = { ...current, ...update(current) };
  localStorage.setItem(WELLBEING_KEY, JSON.stringify(saved));
  if (typeof window !== "undefined") window.dispatchEvent(new Event(WELLBEING_CHANGE));
  return saved;
}

export function saveJournalEntry(date: string, entry: JournalEntry, mode: "create" | "edit" = "create") {
  if (!isValidDate(date) || date > localDate() || !isJournalEntry(entry)) {
    throw new Error("Je dagboek bevat een ongeldige datum of ongeldige antwoorden.");
  }

  return saveWellbeing((current) => {
    const previous = current.dailyJournal?.[date];
    if (mode === "edit" && !previous) throw new Error("Deze reflectie is niet meer beschikbaar.");
    if (mode === "create" && previous) return {};
    return { dailyJournal: { ...current.dailyJournal, [date]: entry } };
  });
}

export function getLegacyGoals(data: Wellbeing) {
  return [...new Set([...(data.goals ?? []), ...(data.customGoals ?? [])])];
}

export function getGoalSummaries(data: Wellbeing) {
  const summaries = (data.personalGoals ?? []).map((goal) => {
    const entry = getGoalActivity(goal.categoryId, goal.activityId);
    return entry ? goalStatement(entry.activity, goal.answers) ?? entry.activity.label : "Opgeslagen doel";
  });
  return [...summaries, ...(data.goals ?? [])];
}

export function savePersonalGoal(categoryId: string, activityId: string, answers: GoalAnswers, existingId?: string) {
  const entry = getGoalActivity(categoryId, activityId);
  if (!entry || !goalStatement(entry.activity, answers)) throw new Error("Dit doel is onvolledig.");

  const applicableAnswers: GoalAnswers = {};
  for (const { id, options } of entry.activity.questions) {
    const value = answers[id];
    if (value !== undefined && options.includes(value)) applicableAnswers[id] = value;
  }

  return saveWellbeing((current) => {
    const goals = current.personalGoals ?? [];
    const previous = existingId
      ? goals.find((goal) => goal.id === existingId && goal.categoryId === categoryId && goal.activityId === activityId)
      : goals.find((goal) => goal.categoryId === categoryId && goal.activityId === activityId);
    if (existingId && !previous) throw new Error("Dit doel is niet meer beschikbaar.");
    const goal: PersonalGoal = {
      id: previous?.id ?? `${categoryId}-${activityId}`,
      type: "activity",
      categoryId,
      activityId,
      answers: applicableAnswers,
    };
    return { personalGoals: previous ? goals.map((item) => item.id === previous.id ? goal : item) : [...goals, goal] };
  });
}

export function removePersonalGoal(id: string) {
  return saveWellbeing((current) => ({ personalGoals: current.personalGoals?.filter((goal) => goal.id !== id) }));
}

export function removeLegacyGoal(label: string) {
  return saveWellbeing((current) => ({
    goals: current.goals?.filter((goal) => goal !== label),
    customGoals: current.customGoals?.filter((goal) => goal !== label),
  }));
}

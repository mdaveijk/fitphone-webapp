import { isDayHabits, type DayHabits } from "./day-habits";

export const goals = ["Studie", "Werk", "Hobby", "Sport", "Lezen", "Vrienden en familie", "Huishoudelijke taken", "Persoonlijke ontwikkeling", "Slaap of rust", "Anders"] as const;

export const challengeCategories = [
  { id: "notifications", title: "Meldingen en onderbrekingen", action: "Zet niet-essentiële meldingen uit" },
  { id: "appAccess", title: "Toegang tot apps beperken", action: "Verplaats je meest afleidende app van je beginscherm" },
  { id: "habit", title: "Doorbreek de gewoonte", action: "Leg je telefoon uit het zicht" },
  { id: "sleep", title: "Slaaproutine verbeteren", action: "Laad je telefoon buiten je slaapkamer op" },
  { id: "morning", title: "Ochtendroutine verbeteren", action: "Begin je ochtend zonder je telefoon" },
  { id: "together", title: "Challenge met elkaar", action: "Spreek met iemand een telefoonvrij moment af" },
] as const;

export type JournalEntry = { challenges?: number; mood?: number; screenUse?: number; goals?: number };
export type Reflection = { learned: string; helped: string; next: string };
type Wellbeing = {
  goals?: string[];
  customGoals?: string[];
  challenge?: { action: string; endsAt: number } | null;
  journal?: Record<string, JournalEntry>;
  reflections?: Record<string, Reflection>;
  dayHabits?: DayHabits;
};

export const WELLBEING_KEY = "fitphone.wellbeing.v1";

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isWellbeing(value: unknown): value is Wellbeing {
  if (!isRecord(value)) return false;
  const { goals, customGoals, challenge, journal, reflections, dayHabits } = value;
  return (goals === undefined || (Array.isArray(goals) && goals.every((goal) => typeof goal === "string")))
    && (customGoals === undefined || (Array.isArray(customGoals) && customGoals.every((goal) => typeof goal === "string")))
    && (challenge == null || (isRecord(challenge) && typeof challenge.action === "string" && typeof challenge.endsAt === "number"))
    && (dayHabits === undefined || isDayHabits(dayHabits))
    && (journal === undefined || (isRecord(journal) && Object.values(journal).every((entry) => isRecord(entry))))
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
  return saved;
}

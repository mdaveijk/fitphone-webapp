import type { CheckPeriod, CheckReflection, Measurement, Platform } from "./types";
import { durationFields, isValidDate, localDate } from "./validation";

export const MAX_CHECK_APPS = 5;
export const MAX_APP_NAME = 100;
export const SUGGESTED_CHECK_APPS = ["WhatsApp", "Instagram", "TikTok", "YouTube", "Snapchat", "Spotify", "Facebook", "Chrome", "Safari", "Signal", "Telegram", "Netflix", "Reddit", "Discord", "LinkedIn"];
export const MAX_CHECK_COUNT = 10000;

export const reflectionQuestions = [
  { key: "satisfaction", question: "Hoe tevreden ben je over je schermgebruik?", low: "Helemaal niet tevreden", high: "Heel tevreden" },
  { key: "relationship", question: "Hoe gezond is jouw relatie met je schermgebruik?", low: "Heel slecht", high: "Heel gezond" },
  { key: "impact", question: "Heeft schermgebruik invloed op hoe je je voelt?", low: "Helemaal niet", high: "Heel veel" },
] as const;

export type CheckDraft = {
  date: string;
  platform: Platform;
  period: CheckPeriod;
  hours: string;
  minutes: string;
  pickups: string;
  notifications: string;
  topApps: string[];
  reflection: Partial<CheckReflection>;
};

type CheckMeasurement = Measurement & Required<Pick<Measurement,
  "period" | "notifications" | "topApps" | "reflection" | "completedAt"
>>;

export function checkPeriod(record: Measurement): CheckPeriod {
  return record.period ?? "daily";
}

export function appNameKey(name: string) {
  return name.trim().toLocaleLowerCase("nl-NL");
}

function isAppSelection(value: unknown): value is string[] {
  return Array.isArray(value) && value.length <= MAX_CHECK_APPS
    && value.every((name) => typeof name === "string" && name === name.trim() && name.length > 0 && name.length <= MAX_APP_NAME)
    && new Set(value.map(appNameKey)).size === value.length;
}

function isRating(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 10;
}

function isReflection(value: unknown, complete: boolean): value is Partial<CheckReflection> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const answers = value as Partial<CheckReflection>;
  return reflectionQuestions.every(({ key }) => (!complete && answers[key] === undefined) || isRating(answers[key]));
}

export function hasCheckReflection(answers: Partial<CheckReflection>): answers is CheckReflection {
  return isReflection(answers, true);
}

function isPeriod(value: unknown): value is CheckPeriod {
  return value === "daily" || value === "weekly";
}

function isCount(value: unknown, period: CheckPeriod): value is number | null {
  return value === null || (typeof value === "number" && value >= 0 && value <= MAX_CHECK_COUNT
    && (period === "weekly" || Number.isInteger(value)));
}

function parseCount(value: string, period: CheckPeriod): number | null {
  if (value === "") return null;
  const format = period === "weekly" ? /^\d{1,5}([.,]\d{1,2})?$/ : /^\d{1,5}$/;
  return format.test(value) ? Number(value.replace(",", ".")) : NaN;
}

function hasBehavior(screenTime: number | null, pickups: number | null, notifications: number | null, apps: string[]) {
  return screenTime !== null || pickups !== null || notifications !== null || apps.length > 0;
}

export function validateCheckBehavior(draft: CheckDraft): string[] {
  const errors: string[] = [];
  const screenTime = durationFields(draft.hours, draft.minutes);
  const pickups = parseCount(draft.pickups, draft.period);
  const notifications = parseCount(draft.notifications, draft.period);
  if (!isValidDate(draft.date) || draft.date > localDate()) errors.push("Kies een geldige meetdatum die niet in de toekomst ligt.");
  if (screenTime === "invalid") errors.push("Gebruik voor schermtijd hele uren en 0–59 minuten, met een maximum van 24 uur.");
  if (!isCount(pickups, draft.period) || !isCount(notifications, draft.period)) {
    errors.push(draft.period === "weekly"
      ? "Gebruik voor de aantallen een waarde van 0 tot 10.000, met maximaal twee decimalen."
      : "Gebruik voor de aantallen hele getallen van 0 tot 10.000.");
  }
  if (!isAppSelection(draft.topApps)) errors.push("Kies maximaal vijf verschillende apps.");
  if (!hasBehavior(screenTime === "invalid" ? null : screenTime, pickups, notifications, draft.topApps) && errors.length === 0) {
    errors.push("Vul ten minste één meting in of kies een app.");
  }
  return errors;
}

export function isCheckMeasurement(value: Measurement): value is CheckMeasurement {
  const { date, platform, source, period, screenTimeMinutes, pickups, pickupMetric, notifications, apps, topApps, reflection, completedAt } = value;
  return (platform === "ios" || platform === "android") && source === "manual" && isPeriod(period)
    && typeof date === "string" && isValidDate(date) && date <= localDate()
    && (screenTimeMinutes === null || (Number.isInteger(screenTimeMinutes) && screenTimeMinutes >= 0 && screenTimeMinutes <= 1440))
    && isCount(pickups, period) && isCount(notifications, period)
    && pickupMetric === (pickups === null ? null : platform === "ios" ? "pickups" : "unlocks")
    && Array.isArray(apps) && apps.length === 0 && isAppSelection(topApps)
    && hasBehavior(screenTimeMinutes, pickups, notifications, topApps)
    && isReflection(reflection, true) && typeof completedAt === "number" && Number.isFinite(completedAt);
}

export function toCheckMeasurement(draft: CheckDraft, reflection: CheckReflection): Measurement {
  const screenTime = durationFields(draft.hours, draft.minutes);
  const pickups = parseCount(draft.pickups, draft.period);
  return {
    date: draft.date,
    platform: draft.platform,
    source: "manual",
    period: draft.period,
    screenTimeMinutes: screenTime === "invalid" ? null : screenTime,
    notifications: parseCount(draft.notifications, draft.period),
    pickups,
    pickupMetric: pickups === null ? null : draft.platform === "ios" ? "pickups" : "unlocks",
    apps: [],
    topApps: draft.topApps,
    reflection,
    completedAt: Date.now(),
  };
}

export const CHECK_DRAFT_KEY = "fitphone.check.draft.v1";

export function isCheckDraft(value: unknown): value is CheckDraft {
  if (!value || typeof value !== "object") return false;
  const draft = value as CheckDraft;
  return (draft.platform === "ios" || draft.platform === "android") && isPeriod(draft.period)
    && [draft.date, draft.hours, draft.minutes, draft.pickups, draft.notifications].every((field) => typeof field === "string")
    && isAppSelection(draft.topApps) && isReflection(draft.reflection, false);
}

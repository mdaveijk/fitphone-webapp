export const journalQuestions = [
  {
    id: "screenUsage",
    label: "Schermgebruik",
    prompt: "Hoe tevreden ben je over je schermgebruik vandaag?",
    context: "(schermtijd, pick-ups en meldingen)",
  },
  {
    id: "personalGoals",
    label: "Persoonlijke doelen",
    prompt: "Hoe tevreden ben je over het behalen van je doelen vandaag?",
  },
  {
    id: "smartphoneUsage",
    label: "Smartphonegebruik",
    prompt: "Hoe tevreden ben je over de manier waarop je je smartphone vandaag hebt gebruikt?",
  },
] as const;

export const journalRatingLabels = {
  1: "Heel ontevreden",
  2: "Ontevreden",
  3: "Neutraal",
  4: "Tevreden",
  5: "Heel tevreden",
} as const;

export type JournalRating = keyof typeof journalRatingLabels;
export type JournalEntry = Record<(typeof journalQuestions)[number]["id"], JournalRating>;

const journalDateFormat = new Intl.DateTimeFormat("nl-NL", { dateStyle: "long" });

export function formatJournalDate(date: string) {
  return journalDateFormat.format(new Date(`${date}T12:00:00`));
}

export function isJournalEntry(value: unknown): value is JournalEntry {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const entry = value as Record<string, unknown>;
  return journalQuestions.every(({ id }) => {
    const rating = entry[id];
    return typeof rating === "number" && Object.hasOwn(journalRatingLabels, rating);
  });
}

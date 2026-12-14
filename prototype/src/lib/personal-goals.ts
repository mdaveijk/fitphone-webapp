import {
  AlarmClock, Bike, BookOpen, BriefcaseBusiness, Brush, Camera, CookingPot,
  Dumbbell, Footprints, GraduationCap, Guitar, HandHeart, House, Moon, NotebookPen,
  Palette, PersonStanding, Puzzle, Sparkles, Sprout, Target, Timer, Users,
  Waves, type LucideIcon,
} from "lucide-react";
import type { TopicTheme } from "../components/TopicCard";

export type GoalQuestionId = "daysPerWeek" | "durationMinutes" | "bedtime";
export type GoalAnswers = Partial<Record<GoalQuestionId, number>>;

export type PersonalGoal = {
  id: string;
  type: "activity";
  categoryId: string;
  activityId: string;
  answers: GoalAnswers;
};

const questionOptions = {
  daysPerWeek: {
    slug: "frequentie",
    title: "Frequentie",
    action: "Frequentie aanpassen",
    options: [1, 2, 3, 4, 5, 6, 7],
    suggested: [3, 5, 7],
    label: (days: number) => days === 7 ? "Elke dag" : days === 1 ? "1 dag per week" : `${days} dagen per week`,
  },
  durationMinutes: {
    slug: "tijdsduur",
    title: "Tijdsduur",
    action: "Tijdsduur aanpassen",
    options: [5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 240],
    suggested: [15, 30, 60],
    label: (minutes: number) => minutes < 60 ? `${minutes} minuten` : `${(minutes / 60).toLocaleString("nl-NL")} uur`,
  },
  bedtime: {
    slug: "bedtijd",
    title: "Bedtijd",
    action: "Bedtijd aanpassen",
    options: [1200, 1230, 1260, 1290, 1320, 1350, 1380, 1410, 0],
    suggested: [1290, 1350, 1410],
    label: (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")} uur`,
  },
};

export type GoalQuestion = {
  id: GoalQuestionId;
  prompt: string;
  required: boolean;
} & (typeof questionOptions)[GoalQuestionId];

export type GoalActivity = {
  id: string;
  label: string;
  icon: LucideIcon;
  questions: readonly GoalQuestion[];
  statement: (timing: string) => string;
};

export type GoalTheme = {
  id: string;
  label: string;
  description: string;
  icon: LucideIcon;
  theme: TopicTheme;
  activities: readonly GoalActivity[];
};

function question(id: GoalQuestionId, prompt: string): GoalQuestion {
  return { id, prompt, required: true, ...questionOptions[id] };
}

function activity(id: string, label: string, icon: LucideIcon, phrase: string, extra: "durationMinutes" | "bedtime" | null = "durationMinutes"): GoalActivity {
  const questions = [question("daysPerWeek", `Hoeveel dagen per week wil je ${phrase}?`)];
  if (extra === "durationMinutes") {
    questions.push(question(extra, `Hoe lang wil je ${phrase} op zo'n dag?`));
  } else if (extra === "bedtime") {
    questions.push(question(extra, "Hoe laat wil je op zo’n dag naar bed gaan?"));
  }
  return { id, label, icon, questions, statement: (timing) => `Ik wil ${timing} ${phrase}.` };
}

export const goalThemes: readonly GoalTheme[] = [
  {
    id: "studie", label: "Studie", icon: GraduationCap, theme: "blue",
    description: "Maak tijd vrij om te leren en met aandacht aan je studie te werken.",
    activities: [
      activity("huiswerk", "Huiswerk maken", NotebookPen, "huiswerk maken"),
      activity("toets", "Leren voor een toets", BookOpen, "leren voor een toets"),
      activity("schoolproject", "Aan een schoolproject werken", GraduationCap, "aan een schoolproject werken"),
    ],
  },
  {
    id: "werk", label: "Werk", icon: BriefcaseBusiness, theme: "sage",
    description: "Maak bewust tijd voor werk dat je wilt doen.",
    activities: [
      activity("betaald-werk", "Betaald werk", BriefcaseBusiness, "betaald werk doen"),
      activity("vrijwilligerswerk", "Vrijwilligerswerk", HandHeart, "vrijwilligerswerk doen"),
    ],
  },
  {
    id: "sport", label: "Sport en beweging", icon: Dumbbell, theme: "sage",
    description: "Maak meer tijd vrij om te bewegen, buiten te zijn of een sport te beoefenen die je leuk vindt.",
    activities: [
      activity("wandelen", "Wandelen", Footprints, "wandelen"),
      activity("fitness", "Fitness", Dumbbell, "fitnessen"),
      activity("hardlopen", "Hardlopen", PersonStanding, "hardlopen"),
      activity("teamsport", "Teamsport", Users, "een teamsport beoefenen"),
      activity("fietsen", "Fietsen", Bike, "fietsen"),
      activity("zwemmen", "Zwemmen", Waves, "zwemmen"),
      activity("yoga", "Yoga", Sparkles, "yoga doen"),
      activity("racketsport", "Racketsport", Target, "een racketsport beoefenen"),
    ],
  },
  {
    id: "hobby", label: "Hobby’s", icon: Palette, theme: "sand",
    description: "Maak tijd voor iets wat je graag doet.",
    activities: [
      activity("muziek", "Muziek maken", Guitar, "muziek maken"),
      activity("gitaar", "Gitaar spelen", Guitar, "gitaar spelen"),
      activity("tekenen", "Tekenen", NotebookPen, "tekenen"),
      activity("schilderen", "Schilderen", Brush, "schilderen"),
      activity("fotografie", "Fotografie", Camera, "fotograferen"),
      activity("schrijven", "Schrijven", NotebookPen, "schrijven"),
      activity("handwerken", "Handwerken", Palette, "handwerken"),
      activity("bakken", "Bakken", CookingPot, "bakken"),
      activity("tuinieren", "Tuinieren", Sprout, "tuinieren"),
    ],
  },
  {
    id: "lezen", label: "Lezen", icon: BookOpen, theme: "lavender",
    description: "Maak tijd om te lezen wat je boeit.",
    activities: [
      activity("boek-lezen", "Een boek lezen", BookOpen, "in een boek lezen"),
      activity("krant-lezen", "Krant of tijdschrift lezen", BookOpen, "de krant of een tijdschrift lezen"),
    ],
  },
  {
    id: "vrienden", label: "Vrienden", icon: Users, theme: "rose",
    description: "Maak meer tijd vrij voor contact met vrienden.",
    activities: [
      activity("afspreken", "Afspreken met vrienden", Users, "met vrienden afspreken", null),
      activity("spel-vrienden", "Een spel spelen met vrienden", Puzzle, "met vrienden een spel spelen"),
    ],
  },
  {
    id: "familie", label: "Familie", icon: House, theme: "sand",
    description: "Besteed aandacht aan de tijd die je samen met familie doorbrengt.",
    activities: [
      activity("familie-bezoeken", "Familie bezoeken", House, "bij familie op bezoek gaan", null),
      activity("samen-eten", "Samen eten", CookingPot, "met familie eten", null),
    ],
  },
  {
    id: "huishouden", label: "Huishoudelijke taken", icon: House, theme: "blue",
    description: "Maak tijd voor klusjes in en om het huis.",
    activities: [
      activity("opruimen", "Opruimen", House, "opruimen"),
      activity("schoonmaken", "Schoonmaken", Sparkles, "schoonmaken"),
      activity("koken", "Koken", CookingPot, "koken"),
    ],
  },
  {
    id: "ontwikkeling", label: "Persoonlijke ontwikkeling", icon: Sprout, theme: "sage",
    description: "Maak tijd om te oefenen met iets dat je wilt leren.",
    activities: [
      activity("taal", "Een taal oefenen", BookOpen, "een taal oefenen"),
      activity("dagboek-schrijven", "Een dagboek bijhouden", NotebookPen, "in mijn dagboek schrijven"),
    ],
  },
  {
    id: "slaap", label: "Slaap en rust", icon: Moon, theme: "lavender",
    description: "Maak ruimte om uit te rusten en rustig naar bed te gaan.",
    activities: [
      activity("naar-bed", "Op tijd naar bed gaan", AlarmClock, "naar bed gaan", "bedtime"),
      activity("slaapritme", "Een vast slaapritme aanhouden", Moon, "naar bed gaan", "bedtime"),
      activity("rustmoment", "Rustmoment nemen", Timer, "rust nemen"),
      activity("rekken", "Rekken voor het slapen", PersonStanding, "rekken voor het slapen"),
      activity("ontspannen", "Ontspannen voor bedtijd", Moon, "ontspannen voor bedtijd"),
    ],
  },
];

export function getGoalActivity(categoryId: string, activityId: string) {
  const theme = goalThemes.find(({ id }) => id === categoryId);
  const activity = theme?.activities.find(({ id }) => id === activityId);
  return theme && activity ? { theme, activity } : undefined;
}

export function hasGoalAnswer({ id, options }: GoalQuestion, answers: GoalAnswers) {
  const value = answers[id];
  return value !== undefined && options.includes(value);
}

export function goalStatement(activity: GoalActivity, answers: GoalAnswers, preview = false) {
  if (!preview && activity.questions.some((question) => question.required && !hasGoalAnswer(question, answers))) return null;
  const timing = activity.questions.flatMap((question) => {
    const value = answers[question.id];
    if (value === undefined || !question.options.includes(value)) return [];
    const label = question.label(value);
    if (question.id === "daysPerWeek") return label.toLocaleLowerCase("nl-NL");
    return question.id === "bedtime" ? `om ${label}` : label;
  });
  return preview && timing.length === 0 ? null : activity.statement(timing.join(" "));
}

export function isPersonalGoal(value: unknown): value is PersonalGoal {
  if (!value || typeof value !== "object") return false;
  const { id, type, categoryId, activityId, answers } = value as Partial<PersonalGoal>;
  return type === "activity"
    && [id, categoryId, activityId].every((field) => typeof field === "string" && field.length > 0)
    && Boolean(answers && typeof answers === "object" && !Array.isArray(answers)
      && Object.values(answers).every((answer) => Number.isInteger(answer)));
}

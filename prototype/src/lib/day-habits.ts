import { Bed, Bike, BookOpen, Coffee, Moon, Sandwich, Settings, Smartphone, Sunrise, Users, Utensils } from "lucide-react";

export const dayHabits = [
  {
    id: "waking_up", label: "Wakker worden", clockLabel: "Opstaan", icon: Sunrise,
    question: "Sta je op zonder direct op je telefoon te kijken?", moment: "bij het opstaan",
  },
  {
    id: "breakfast", label: "Ontbijten", clockLabel: "Ontbijt", icon: Coffee,
    question: "Ontbijt je zonder je telefoon te gebruiken?", moment: "tijdens het ontbijt",
  },
  {
    id: "studying", label: "Studeren of werken", clockLabel: "Studeren", icon: BookOpen,
    question: "Kun je studeren of werken zonder afleiding van je telefoon?", moment: "tijdens het studeren of werken",
  },
  {
    id: "lunch", label: "Lunchen", clockLabel: "Lunch", icon: Sandwich,
    question: "Lunch je zonder je telefoon te gebruiken?", moment: "tijdens de lunch",
  },
  {
    id: "leisure", label: "Vrije tijd", clockLabel: "Vrije tijd", icon: Bike,
    question: "Neem je bewust momenten zonder je telefoon in je vrije tijd?", moment: "op een moment in mijn vrije tijd",
  },
  {
    id: "dinner", label: "Avondeten", clockLabel: "Avondeten", icon: Utensils,
    question: "Eet je 's avonds zonder je telefoon te gebruiken?", moment: "tijdens het avondeten",
  },
  {
    id: "bedtime", label: "Naar bed gaan", clockLabel: "Naar bed", icon: Moon,
    question: "Leg je je telefoon een uur voor het slapengaan weg?", moment: "een uur voor het slapengaan",
  },
  {
    id: "sleeping", label: "Slapen", clockLabel: "Slapen", icon: Bed,
    question: "Slaap je zonder je telefoon binnen handbereik?", moment: "als ik ga slapen",
  },
] as const;

export const dayStrategies = [
  { id: "away", label: "Telefoon wegleggen", description: "Creëer momenten zonder je telefoon.", icon: Smartphone },
  { id: "settings", label: "Instellingen aanpassen", description: "Laat je telefoon voor jou werken.", icon: Settings },
  { id: "together", label: "Samen aan de slag", description: "Werk samen aan gezondere gewoontes.", icon: Users },
] as const;

export type DayHabit = (typeof dayHabits)[number];
export type HabitId = DayHabit["id"];
export type StrategyId = (typeof dayStrategies)[number]["id"];

export function getStrategy(id?: string) {
  return dayStrategies.find((strategy) => strategy.id === id);
}
type ByHabit<T> = Partial<Record<HabitId, T>>;
export type HabitAnswers = ByHabit<boolean | null>;

type Assessment = {
  answers: HabitAnswers;
  position: HabitId;
  startedAt: number;
  updatedAt: number;
  completedAt?: number;
};

type HabitChallenge = { strategy: StrategyId; startedAt: number };
export type DayHabits = {
  assessment?: Assessment;
  selection?: ByHabit<{ strategy?: StrategyId }>;
  active?: ByHabit<HabitChallenge>;
};

export function getAnswerCounts(answers: HabitAnswers = {}) {
  const yes = dayHabits.filter(({ id }) => answers[id] === true).length;
  const no = dayHabits.filter(({ id }) => answers[id] === false).length;
  return { yes, no, answered: yes + no };
}

export function isAssessmentComplete(assessment?: Assessment) {
  return assessment?.completedAt !== undefined && getAnswerCounts(assessment.answers).answered === dayHabits.length;
}

export function updateHabitAnswer(data: DayHabits, id: HabitId, answer: boolean, source: "clock" | "questionnaire") {
  const now = Date.now();
  const answers = { ...data.assessment?.answers, [id]: answer };
  const assessment = {
    ...data.assessment,
    answers,
    position: source === "questionnaire" ? id : data.assessment?.position ?? dayHabits[0].id,
    startedAt: data.assessment?.startedAt ?? now,
    updatedAt: now,
  };
  if (source === "clock" && getAnswerCounts(answers).answered === dayHabits.length) {
    assessment.completedAt ??= now;
  }
  const selection = { ...data.selection };
  if (answer) delete selection[id];
  return { ...data, assessment, selection };
}

export function getSelectedHabits(data: DayHabits) {
  return dayHabits.filter(({ id }) => data.selection?.[id] && canSelectHabit(data, id));
}

export function canSelectHabit(data: DayHabits, id: HabitId) {
  return data.assessment?.answers[id] === false && !data.active?.[id];
}

export function getChallengeAction(habit: DayHabit, strategy: StrategyId) {
  const { id, moment } = habit;
  const togetherAction = id === "bedtime" || id === "sleeping"
    ? "om telefoons buiten de slaapkamer te laten"
    : `om ${moment} de telefoon weg te leggen`;
  switch (strategy) {
    case "away":
      return `Ik leg mijn telefoon weg ${moment}.`;
    case "settings":
      return `Ik zet mijn meldingen uit ${moment}.`;
    case "together":
      return `Ik spreek met iemand af ${togetherAction}.`;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStrategy(value: unknown) {
  return dayStrategies.some(({ id }) => id === value);
}

function isTime(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 8.64e15;
}

function isChallenge(value: unknown): value is Record<string, unknown> {
  return isRecord(value) && isStrategy(value.strategy) && isTime(value.startedAt);
}

function isHabitMap(value: unknown, isEntry: (entry: unknown) => boolean) {
  return isRecord(value) && Object.values(value).every(isEntry);
}

export function isDayHabits(value: unknown): value is DayHabits {
  if (!isRecord(value)) return false;
  const { assessment, selection, active } = value;
  return (assessment === undefined || (isRecord(assessment)
    && isHabitMap(assessment.answers, (answer) => answer === null || typeof answer === "boolean")
    && typeof assessment.position === "string"
    && isTime(assessment.startedAt) && isTime(assessment.updatedAt)
    && (assessment.completedAt === undefined || isTime(assessment.completedAt))))
    && (selection === undefined || isHabitMap(selection, (entry) =>
      isRecord(entry) && (entry.strategy === undefined || isStrategy(entry.strategy))))
    && (active === undefined || isHabitMap(active, isChallenge));
}

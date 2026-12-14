import type { SituationId } from "./challenges";
import type { StrategyId } from "./day-habits";

type InterventionKind = "habit" | "setting" | "experiment" | "agreement";
export type GuidanceId = "screen-time" | "grey" | "focus" | "airplane" | "uninstall";
export type InterventionChoice = { id: string; label: string; phrase: string };
type InterventionValues = { appName?: string; dailyMinutes?: number; choice?: string };

export type Intervention = {
  kind: InterventionKind;
  id: string;
  strategy: StrategyId;
  label: string;
  title: string;
  sentence: (moment: string, situation: SituationId, values: InterventionValues) => string;
  situations?: readonly SituationId[];
  description?: string;
  why?: string;
  tip?: string;
  caution?: string;
  guidance?: GuidanceId;
  knowledge?: "aandacht-en-concentratie" | "slaap" | "sociale-betrokkenheid" | "stress" | "technologie-en-aandacht";
  app?: "optional" | "required";
  dailyLimit?: boolean;
  choice?: { question: string; options: readonly InterventionChoice[] };
  timed?: boolean;
};

const dailySituations: readonly SituationId[] = ["waking_up", "breakfast", "studying", "lunch", "leisure", "dinner", "bedtime", "sleeping", "exercise", "social", "class", "in-between"];
const mealSituations = ["breakfast", "lunch", "dinner"] as const;
const temporarySettings = [...dailySituations.filter((id) => id !== "sleeping"), "anytime"] as const;

function contextual(label: string) {
  return (moment: string) => moment ? `${label} ${moment}.` : `${label}.`;
}

export const interventions: readonly Intervention[] = [
  {
    id: "put-away", strategy: "away", kind: "habit", label: "Ik leg mijn telefoon weg", title: "Mijn telefoon wegleggen", timed: true,
    sentence: (moment, situation) => situation === "bedtime"
      ? `Ik leg mijn telefoon ${moment} weg.`
      : contextual("Ik leg mijn telefoon weg")(moment),
    why: "Probeer een vaste plek buiten je zicht of bereik. Merk op wanneer je tijdens je bezigheid toch naar je telefoon wilt grijpen.",
    knowledge: "aandacht-en-concentratie",
  },
  {
    id: "phone-outside-bedroom", strategy: "away", kind: "habit", label: "Ik leg mijn telefoon buiten mijn slaapkamer",
    title: "Mijn slaapkamer telefoonvrij", situations: ["bedtime", "sleeping"], timed: true,
    sentence: (moment, situation) => situation === "bedtime"
      ? `Ik leg mijn telefoon ${moment} buiten mijn slaapkamer.` : "Ik laat mijn telefoon buiten mijn slaapkamer terwijl ik slaap.",
    why: "Kies een vaste plek buiten je slaapkamer en kijk hoe een avond met je telefoon op die plek voor je voelt.",
    tip: "Gebruik je je telefoon als wekker? Als je al een losse wekker hebt, kun je die gebruiken.",
    knowledge: "slaap",
  },
  {
    id: "breakfast-before-phone", strategy: "away", kind: "habit", label: "Ik ontbijt voordat ik op mijn telefoon kijk",
    title: "Eerst ontbijten", situations: ["breakfast"],
    sentence: () => "Ik ontbijt voordat ik op mijn telefoon kijk.",
    why: "Kies vooraf waar je telefoon tijdens het ontbijt blijft liggen. Kijk hoe het voelt om daarna pas je telefoon te pakken.",
  },
  {
    id: "phone-away-with-friends", strategy: "away", kind: "habit", label: "Ik leg mijn telefoon weg als ik met vrienden ben",
    title: "Mijn telefoon weg bij vrienden", situations: ["social"], knowledge: "sociale-betrokkenheid",
    sentence: () => "Ik leg mijn telefoon weg als ik met vrienden ben.",
  },
  {
    id: "leave-phone-in-between", strategy: "away", kind: "habit", label: "Ik laat mijn telefoon liggen tijdens korte wachtmomenten",
    title: "Een wachtmoment zonder telefoon", situations: ["in-between", "leisure", "social"],
    sentence: () => "Als ik even moet wachten, laat ik mijn telefoon liggen.",
    why: "Probeer het eens als iemand kort wegloopt of je ergens moet wachten. Merk op wat je anders doet in die tijd.",
  },
  {
    id: "phone-free-period", strategy: "away", kind: "experiment", label: "Ik probeer een periode zonder smartphone",
    title: "Een periode zonder smartphone", situations: ["anytime"],
    sentence: (_moment, _situation, { choice }) => `Ik probeer ${choice ?? "een periode"} zonder smartphone.`,
    description: "Kies een periode die past bij je afspraken en bereikbaarheid.",
    why: "Bedenk vooraf wat je zonder je telefoon wilt doen. Kijk na afloop terug op wat je miste en wat je opviel.",
    choice: { question: "Welke periode wil je proberen?", options: [
      { id: "evening", label: "Een avond", phrase: "een avond" },
      { id: "half-day", label: "Een halve dag", phrase: "een halve dag" },
      { id: "day", label: "Een dag", phrase: "een dag" },
    ] },
  },
  {
    id: "out-of-sight", strategy: "away", kind: "habit", label: "Ik leg mijn telefoon uit het zicht", title: "Mijn telefoon uit het zicht", timed: true,
    sentence: contextual("Ik leg mijn telefoon uit het zicht"),
  },
  {
    id: "other-room", strategy: "away", kind: "habit", label: "Ik laat mijn telefoon in een andere ruimte", title: "Mijn telefoon in een andere ruimte", timed: true,
    sentence: contextual("Ik laat mijn telefoon in een andere ruimte"),
  },
  {
    id: "in-bag", strategy: "away", kind: "habit", label: "Ik berg mijn telefoon op in mijn tas", title: "Mijn telefoon in mijn tas", timed: true,
    sentence: contextual("Ik leg mijn telefoon in mijn tas"), situations: ["breakfast", "studying", "lunch", "leisure", "dinner", "exercise", "social", "class", "in-between"],
    tip: "Heeft je tas of rugzak een vak met een rits? Probeer je telefoon daarin op te bergen.",
  },
  {
    id: "face-down", strategy: "away", kind: "habit", label: "Ik leg mijn telefoon met het scherm naar beneden", title: "Mijn scherm naar beneden", timed: true,
    sentence: contextual("Ik leg mijn telefoon met het scherm naar beneden"), situations: ["studying", ...mealSituations, "social"],
  },
  {
    id: "notifications-off", strategy: "settings", kind: "habit", label: "Ik schakel mijn meldingen uit", title: "Meldingen uitschakelen", timed: true,
    sentence: (moment, situation) => situation === "bedtime"
      ? `Ik schakel mijn meldingen ${moment} uit.`
      : contextual("Ik schakel mijn meldingen uit")(moment),
    situations: temporarySettings,
    why: "Kies welke meldingen kunnen wachten en wanneer je ze wilt bekijken.",
    knowledge: "stress",
  },
  {
    id: "do-not-disturb", strategy: "settings", kind: "habit", label: "Ik zet ‘Niet storen’ aan", title: "Niet storen inschakelen", timed: true,
    sentence: (moment) => moment ? `Ik zet ${moment} ‘Niet storen’ aan.` : "Ik zet ‘Niet storen’ aan.",
    description: "Kies zelf welke meldingen je nog wilt ontvangen.",
    caution: "Niet storen kan ook oproepen stilhouden. Controleer welke personen, oproepen en wekkers je hebt toegestaan.",
    guidance: "focus",
    why: "Probeer een studie- of werksessie met minder onderbrekingen en kies wanneer je berichten weer wilt bekijken.",
    knowledge: "aandacht-en-concentratie",
  },
  {
    id: "silent", strategy: "settings", kind: "habit", label: "Ik zet mijn beltoon uit", title: "Mijn beltoon uitschakelen", timed: true,
    sentence: contextual("Ik zet mijn beltoon uit"), situations: ["breakfast", "lunch", "dinner", "leisure", "studying", "class", "exercise", "social", "sleeping", "anytime"],
    why: "Probeer een moment met minder meldingsgeluiden. Controleer apart of je telefoon nog trilt.",
  },
  {
    id: "airplane-mode", strategy: "settings", kind: "experiment", label: "Ik probeer de vliegtuigmodus",
    title: "Vliegtuigmodus proberen", situations: ["studying", "anytime"], guidance: "airplane",
    sentence: (moment, _situation, { choice }) => contextual(`Ik zet mijn telefoon ${choice ?? "een tijdje"} in vliegtuigmodus`)(moment),
    caution: "Vliegtuigmodus schakelt je mobiele verbinding uit. Oproepen, berichten en internet kunnen wegvallen. Kies een moment waarop je niet bereikbaar hoeft te zijn.",
    choice: { question: "Hoelang wil je dit proberen?", options: [
      { id: "half-hour", label: "30 minuten", phrase: "30 minuten" },
      { id: "hour", label: "1 uur", phrase: "één uur" },
      { id: "two-hours", label: "2 uur", phrase: "twee uur" },
    ] },
  },
  {
    id: "app-limit", strategy: "settings", kind: "setting", label: "Ik stel tijdslimieten in voor apps", title: "Tijdslimieten voor apps",
    sentence: (_moment, _situation, { appName, dailyMinutes }) => appName && dailyMinutes
      ? `Ik stel voor ${appName} een limiet van ${dailyMinutes} minuten per dag in.` : "Ik stel tijdslimieten in voor apps.",
    situations: ["anytime"], app: "required", dailyLimit: true, guidance: "screen-time",
    why: "Kies vooraf hoeveel tijd je aan een app wilt besteden. Gebruik de ingestelde limiet als moment om opnieuw te kiezen.",
    knowledge: "technologie-en-aandacht",
  },
  {
    id: "app-notifications", strategy: "settings", kind: "setting", label: "Ik schakel meldingen van specifieke apps uit", title: "Meldingen per app aanpassen",
    sentence: (_moment, _situation, { appName }) => appName
      ? `Ik schakel meldingen van ${appName} uit.` : "Ik schakel meldingen van specifieke apps uit.",
    situations: ["anytime"], app: "optional", knowledge: "stress",
  },
  {
    id: "greyscale", strategy: "settings", kind: "setting", label: "Ik zet mijn telefoon in grijstinten", title: "Mijn scherm in grijstinten",
    sentence: contextual("Ik zet mijn telefoon in grijstinten"), situations: ["anytime"],
    guidance: "grey",
    why: "Probeer hoe het scherm zonder kleur voor jou voelt. Let erop of je meldingsbadges of apps anders opmerkt.",
  },
  {
    id: "app-access", strategy: "settings", kind: "setting", label: "Ik verplaats een afleidende app van mijn beginscherm", title: "Een afleidende app verplaatsen",
    sentence: contextual("Ik verplaats een afleidende app van mijn beginscherm"), situations: ["anytime"],
  },
  {
    id: "delete-app", strategy: "settings", kind: "setting", label: "Ik verwijder een afleidende app", title: "Een afleidende app verwijderen",
    sentence: (_moment, _situation, { appName }) => appName ? `Ik verwijder ${appName} van mijn telefoon.` : "Ik verwijder een afleidende app.",
    situations: ["anytime"], app: "optional", guidance: "uninstall",
    why: "Kies één app die je minder wilt gebruiken. Kijk wat je met die tijd wilt doen.",
  },
  {
    id: "lock-screen-reminder", strategy: "settings", kind: "setting", label: "Ik zet een herinnering op mijn toegangsscherm",
    title: "Bewust ontgrendelen", situations: ["anytime"],
    sentence: () => "Ik zet een herinnering op mijn toegangsscherm om even stil te staan voordat ik ontgrendel.",
    tip: "Kies bijvoorbeeld een achtergrond met de vraag ‘Wat wil ik nu doen?’ Laat je bestaande beveiliging actief.",
    knowledge: "technologie-en-aandacht",
  },
  {
    id: "usage-awareness", strategy: "settings", kind: "habit", label: "Ik bekijk mijn smartphonegebruik in Schermtijd of Digitaal welzijn",
    title: "Mijn smartphonegebruik bekijken", situations: ["anytime"], guidance: "screen-time",
    sentence: () => "Ik bekijk wat Schermtijd of Digitaal welzijn laat zien over mijn appgebruik.",
    why: "Kies één app waarvan je wilt weten hoeveel tijd je eraan besteedt. Vergelijk je verwachting met wat je op je toestel ziet.",
  },
  {
    id: "phone-free-together", strategy: "together", kind: "agreement", label: "Ik spreek samen een telefoonvrij moment af", title: "Samen een telefoonvrij moment",
    sentence: (moment, situation) => mealSituations.some((id) => id === situation)
      ? `Ik spreek met iemand een telefoonvrij moment af ${moment}.`
      : moment ? `Ik spreek met iemand af om ${moment} zonder telefoon te zijn.` : "Ik spreek met iemand een telefoonvrij moment af.",
    situations: dailySituations.filter((id) => id !== "sleeping"),
    why: "Spreek af wanneer het moment begint en waar jullie telefoons liggen.",
    knowledge: "sociale-betrokkenheid",
  },
  {
    id: "put-away-together", strategy: "together", kind: "agreement", label: "Ik leg samen met iemand mijn telefoon weg", title: "Samen onze telefoons wegleggen",
    sentence: (moment, situation) => situation === "sleeping"
      ? "Ik spreek met iemand af om onze telefoons buiten de slaapkamer te laten."
      : `Ik spreek met iemand af om ${moment} onze telefoons weg te leggen.`,
    situations: dailySituations,
  },
  {
    id: "focus-together", strategy: "together", kind: "agreement", label: "Ik spreek met iemand af om zonder telefoon te studeren of werken",
    title: "Samen met aandacht", sentence: () => "Ik spreek met iemand af om zonder afleiding van onze telefoons te studeren of werken.",
    situations: ["studying"],
    knowledge: "aandacht-en-concentratie",
  },
  {
    id: "phone-free-place", strategy: "together", kind: "agreement", label: "Ik spreek thuis een telefoonvrije plek af",
    title: "Samen een telefoonvrije plek", situations: ["anytime"],
    sentence: (_moment, _situation, { choice }) => `Ik spreek met iemand thuis af om onze telefoons ${choice ?? "op een afgesproken plek"} weg te laten.`,
    knowledge: "sociale-betrokkenheid",
    choice: { question: "Welke plek spreken jullie af?", options: [
      { id: "table", label: "Aan tafel", phrase: "aan tafel" },
      { id: "living-room", label: "In de woonkamer", phrase: "in de woonkamer" },
      { id: "bedroom", label: "In de slaapkamer", phrase: "in de slaapkamer" },
    ] },
  },
  {
    id: "phone-free-period-together", strategy: "together", kind: "agreement", label: "Ik probeer samen een periode zonder smartphone",
    title: "Samen een periode zonder smartphone", situations: ["anytime"],
    sentence: (_moment, _situation, { choice }) => `Ik spreek af om samen ${choice ?? "een periode"} zonder smartphone door te brengen.`,
    knowledge: "sociale-betrokkenheid",
    choice: { question: "Welke periode spreken jullie af?", options: [
      { id: "hour", label: "1 uur", phrase: "één uur" },
      { id: "evening", label: "Een avond", phrase: "een avond" },
      { id: "day", label: "Een dag", phrase: "een dag" },
    ] },
  },
  {
    id: "support", strategy: "together", kind: "agreement", label: "Ik spreek met iemand af om elkaar te ondersteunen", title: "Elkaar ondersteunen",
    sentence: contextual("Ik spreek met iemand af om elkaar te ondersteunen bij onze smartphonegewoontes"), situations: ["anytime"],
  },
  {
    id: "talk", strategy: "together", kind: "agreement", label: "Ik bespreek mijn smartphonegewoontes met iemand", title: "Mijn smartphonegewoontes bespreken",
    sentence: contextual("Ik bespreek mijn smartphonegewoontes met iemand"), situations: ["anytime"],
  },
];

export function getIntervention(id?: string) {
  return interventions.find((intervention) => intervention.id === id);
}


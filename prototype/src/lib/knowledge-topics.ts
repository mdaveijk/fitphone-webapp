import { Activity, LayoutGrid, Lightbulb, Moon, Settings, Smartphone, Target, Users, Zap, type LucideIcon } from "lucide-react";
import type { TopicTheme } from "../components/TopicCard";

export type KnowledgeTopic = {
  id: string;
  title: string;
  icon: LucideIcon;
  theme: TopicTheme;
  intro: string;
  paragraphs?: string[];
  websiteUrl?: string;
};

export const FITPHONE_WEBSITE = "https://fitphone.nl/";
export const SHOW_PRACTICAL_TOOLS = false;

export const educationTopics: readonly KnowledgeTopic[] = [
  {
    id: "aandacht-en-concentratie", title: "Aandacht en concentratie", icon: Target, theme: "peach",
    intro: "Je bent aan het studeren en grijpt naar je telefoon zodra je even vastloopt. Herkenbaar? Gebruik dat moment om op te merken waar je aandacht naartoe gaat.",
    paragraphs: ["Kies één taak en leg je telefoon even uit het zicht. Merk op wanneer je de neiging krijgt om te kijken.", "Kijk na afloop terug: wanneer wilde je je telefoon pakken en wat wilde je op dat moment doen?"],
  },
  {
    id: "slaap", title: "Slaap", icon: Moon, theme: "lavender",
    intro: "Je wilt gaan slapen, maar één bericht lezen loopt uit op langer scrollen. Hoe wil je jouw avond afsluiten?",
    paragraphs: ["Probeer een avondroutine waarbij je telefoon op een vaste plek blijft liggen. Bepaal vooraf wanneer je nog bereikbaar wilt zijn.", "Kies iets wat past bij dat laatste stukje van je avond, zoals een paar bladzijden lezen of je spullen voor morgen klaarleggen. Kijk de volgende ochtend hoe dat voor je voelde."],
  },
  {
    id: "sociale-betrokkenheid", title: "Sociale betrokkenheid", icon: Users, theme: "rose",
    intro: "Soms helpt je telefoon je om contact te houden. Op andere momenten wil je je aandacht juist geven aan de mensen die bij je zijn.",
    paragraphs: ["Bespreek met elkaar wanneer telefoons welkom zijn. Tijdens een gesprek kun je afspreken om ze even weg te leggen.", "Denk aan een moment waarop je echt aandacht voor iemand had. Wat hielp daarbij?"],
  },
  {
    id: "fysieke-gevolgen", title: "Fysieke gevolgen", icon: Activity, theme: "sage",
    intro: "Let tijdens het scrollen een keer op hoe je zit, hoe je je telefoon vasthoudt en hoe lang je in dezelfde houding blijft.",
    paragraphs: ["Wissel je houding af en neem af en toe een pauze van je scherm. Gebruik een bezigheid zonder telefoon als herinnering.", "Kies bijvoorbeeld een moment dat toch al in je dag zit, zoals water halen of opstaan tussen twee taken."],
  },
  {
    id: "stress", title: "Stress", icon: Zap, theme: "sand",
    intro: "Een melding kan voelen als iets waarop je meteen moet reageren. Welke meldingen wil je direct zien en welke kunnen wachten?",
    paragraphs: ["Let op welke meldingen je onrustig maken. Zet een melding die kan wachten uit en kies zelf een moment om te kijken.", "Houd het bij één soort melding en kijk na een dag of die keuze goed voelt."],
  },
  {
    id: "technologie-en-aandacht", title: "Hoe technologie je aandacht vasthoudt", icon: Smartphone, theme: "blue",
    intro: "Je opent een app voor één filmpje en het volgende begint al. Dit is een moment waarop je kunt kiezen of je wilt blijven kijken.",
    paragraphs: ["Functies zoals automatisch afspelen halen een natuurlijk stopmoment weg. Kies vooraf wat je wilt bekijken en wanneer je wilt stoppen.", "Probeer automatisch afspelen uit te zetten waar dat kan, of sluit de app zodra je hebt gezien waarvoor je kwam."],
  },
];

export const practicalTopics: readonly KnowledgeTopic[] = [
  { id: "wat-echt-werkt", title: "Wat echt werkt", icon: Lightbulb, theme: "sand", intro: "Kies één kleine verandering die past bij jouw doel. Probeer die uit en schrijf op wat je helpt om haar vol te houden." },
  { id: "aanbevolen-apps", title: "Aanbevolen apps", icon: LayoutGrid, theme: "blue", intro: "Begin met de hulpmiddelen die je telefoon al heeft voor schermtijd en focus. Kijk welke functie aansluit op jouw doel." },
  { id: "telefooninstellingen", title: "Telefooninstellingen", icon: Settings, theme: "blue", intro: "Kijk welke apps meldingen mogen sturen. Stel een focusmodus in voor een moment waarop je minder onderbroken wilt worden." },
];

import { ChartNoAxesColumn, Sprout, Target, Zap, type LucideIcon } from "lucide-react";
import { CHALLENGE_PATH, CHANGE_PATH, CHECK_PATH, CHOOSE_PATH } from "./navigation";

export type FitphoneStep = {
  href: string;
  title: string;
  icon: LucideIcon;
  description: string;
};

export const FITPHONE_STEPS = [
  {
    href: CHECK_PATH,
    title: "Check",
    icon: ChartNoAxesColumn,
    description: "Krijg inzicht in je smartphonegebruik.",
  },
  {
    href: CHOOSE_PATH,
    title: "Choose",
    icon: Target,
    description: "Kies waar je je aandacht aan wilt besteden.",
  },
  {
    href: CHALLENGE_PATH,
    title: "Challenge",
    icon: Zap,
    description: "Probeer gezondere gewoontes uit met je smartphone.",
  },
  {
    href: CHANGE_PATH,
    title: "Change",
    icon: Sprout,
    description: "Kijk terug en houd vast wat voor jou werkt.",
  },
] as const satisfies readonly FitphoneStep[];

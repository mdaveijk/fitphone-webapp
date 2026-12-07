import type { IconName } from "../components/Icon";

export type FitphoneStep = {
  href: string;
  title: string;
  icon: IconName;
  description: string;
};

export const FITPHONE_STEPS = [
  {
    href: "/check",
    title: "Check",
    icon: "chart",
    description: "Krijg inzicht in je smartphonegebruik.",
  },
  {
    href: "/choose",
    title: "Choose",
    icon: "target",
    description: "Kies waar je je aandacht aan wilt besteden.",
  },
  {
    href: "/challenge",
    title: "Challenge",
    icon: "bolt",
    description: "Probeer gezondere gewoontes uit met je smartphone.",
  },
  {
    href: "/change",
    title: "Change",
    icon: "sprout",
    description: "Kijk terug en houd vast wat voor jou werkt.",
  },
] as const satisfies readonly FitphoneStep[];

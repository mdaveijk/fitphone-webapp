export const HOME_PATH = "/home";
export const STEPS_PATH = "/stappen";
export const JOURNAL_PATH = "/dagboek";
export const KNOWLEDGE_PATH = "/kennis";
export const SETTINGS_PATH = "/instellingen";
export const CHECK_PATH = "/check";
export const ENTRY_PATH = "/check/gegevens-invullen";
export const CHECK_HABITS_PATH = "/check/gewoontes";
export const CHECK_REFLECTION_PATH = "/check/reflectie";
export const CHOOSE_PATH = "/choose";
export const CHALLENGE_PATH = "/challenge";
export const CHANGE_PATH = "/change";
export const CHALLENGE_DETAIL_PATH = "/challenge/24-uur";
export const DAY_INTRO_PATH = "/check/24-uur";
export const DAY_QUESTIONS_PATH = "/check/24-uur/vragen";
export const DAY_OVERVIEW_PATH = "/check/24-uur/mijn-dag";
export const DAY_CHOOSE_PATH = "/choose/gewoonte-doorbreken";
export const DAY_SETUP_PATH = "/challenge/mijn-24-uur";
export const WELCOME_PATH = "/welkom";
export const NAME_PATH = "/je-naam";
export const METHOD_PATH = "/hoe-werkt-het";
export const INTRO_VIDEO_PATH = "/introductievideo";
export const FROM_STEPS = "?van=stappen";

export function getStepsSuffix(params: URLSearchParams) {
  return params.get("van") === "stappen" ? FROM_STEPS : "";
}

export function getCheckClockSuffix(params: URLSearchParams) {
  const search = new URLSearchParams(getStepsSuffix(params));
  search.set("check", "1");
  return `?${search}`;
}

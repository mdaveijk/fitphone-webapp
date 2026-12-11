export const HOME_PATH = "/home";
export const STEPS_PATH = "/stappen";
export const JOURNAL_PATH = "/dagboek";
export const KNOWLEDGE_PATH = "/kennis";
export const SETTINGS_PATH = "/instellingen";
export const CHECK_PATH = "/check";
export const ENTRY_PATH = "/check/gegevens-invullen";
export const CHOOSE_PATH = "/choose";
export const CHALLENGE_PATH = "/challenge";
export const CHALLENGE_DETAIL_PATH = "/challenge/24-uur";
export const CHANGE_PATH = "/change";
export const WELCOME_PATH = "/welkom";
export const NAME_PATH = "/je-naam";
export const METHOD_PATH = "/hoe-werkt-het";
export const INTRO_VIDEO_PATH = "/introductievideo";
export const FROM_STEPS = "?van=stappen";

export function getStepsSuffix(params: URLSearchParams) {
  return params.get("van") === "stappen" ? FROM_STEPS : "";
}

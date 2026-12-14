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
export const CHALLENGE_NEW_PATH = "/challenge/nieuw";
export const CHALLENGE_REVIEW_PATH = "/challenge/bekijken/:challengeId";
export const CHALLENGE_EDIT_PATH = "/challenge/bekijken/:challengeId/bewerken";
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

export function newChallengePath(suffix = "", context: {
  strategy?: string; situation?: string; actionId?: string; goalId?: string; selectedMoment?: string;
} = {}) {
  const params = new URLSearchParams(suffix);
  if (context.strategy) params.set("aanpak", context.strategy);
  if (context.situation) params.set("moment", context.situation);
  if (context.actionId) params.set("actie", context.actionId);
  if (context.goalId) params.set("doel", context.goalId);
  if (context.selectedMoment) params.set("gekozen", context.selectedMoment);
  return params.size ? `${CHALLENGE_NEW_PATH}?${params}` : CHALLENGE_NEW_PATH;
}

export function challengeReviewPath(id: string, suffix = "", edit = false) {
  return `${CHALLENGE_PATH}/bekijken/${encodeURIComponent(id)}${edit ? "/bewerken" : ""}${suffix}`;
}

export function chooseGoalPath(id: string) {
  return `${CHOOSE_PATH}/doelen/${encodeURIComponent(id)}`;
}

export function getCheckClockSuffix(params: URLSearchParams) {
  const search = new URLSearchParams(getStepsSuffix(params));
  search.set("check", "1");
  return `?${search}`;
}

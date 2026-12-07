const NAME_KEY = "fitphone.onboarding.name";
const COMPLETE_KEY = "fitphone.onboarding.complete";

export function readOnboardingName() {
  try {
    return localStorage.getItem(NAME_KEY) ?? "";
  } catch {
    return "";
  }
}

export function hasCompletedOnboarding() {
  try {
    return localStorage.getItem(COMPLETE_KEY) === "true" || Boolean(readOnboardingName());
  } catch {
    return false;
  }
}

export function completeOnboarding(name: string) {
  try {
    if (name) {
      localStorage.setItem(NAME_KEY, name);
    } else {
      localStorage.removeItem(NAME_KEY);
    }
    localStorage.setItem(COMPLETE_KEY, "true");
  } catch {
    // Continue when the browser restricts storage.
  }
}

const NAME_KEY = "fitphone.onboarding.name";

export function readOnboardingName() {
  try {
    return localStorage.getItem(NAME_KEY) ?? "";
  } catch {
    return "";
  }
}

export function saveOnboardingName(name: string) {
  try {
    if (name) {
      localStorage.setItem(NAME_KEY, name);
    } else {
      localStorage.removeItem(NAME_KEY);
    }
  } catch {
    // Continue when the browser restricts storage.
  }
}

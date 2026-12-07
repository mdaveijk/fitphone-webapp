import { useState, type FormEvent } from "react";
import { STEPS_PATH } from "../lib/navigation";
import { completeOnboarding, readOnboardingName } from "../lib/onboarding-profile";
import { Icon } from "./Icon";

export function PersonalGreeting({ name, preview = false }: { name: string; preview?: boolean }) {
  return (
    <div className="personal-greeting">
      {preview && <p className="personal-greeting-label">Zo begroeten we je</p>}
      <h2>{name ? `Welkom, ${name}!` : "Welkom!"}</h2>
      <p>Waar wil jij vandaag je aandacht aan geven?</p>
    </div>
  );
}

export function NameEntry({ title }: { title: string }) {
  const [name, setName] = useState(readOnboardingName);

  function continueOnboarding(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    completeOnboarding(name.trim());
    window.location.assign(STEPS_PATH);
  }

  return (
    <main className="onboarding-main name-entry">
      <div className="name-entry-intro">
        <span className="onboarding-step-icon">
          <Icon name="person" size={42} />
        </span>
        <h1 className="onboarding-title">{title}</h1>
        <p>We gebruiken je naam om Fitphone persoonlijker te maken.</p>
      </div>
      <form className="name-entry-form" onSubmit={continueOnboarding}>
        <div className="name-entry-field">
          <label htmlFor="onboarding-name">Je naam (optioneel)</label>
          <input
            id="onboarding-name"
            type="text"
            autoComplete="given-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <PersonalGreeting name={name.trim()} preview />
        <button className="onboarding-action onboarding-primary name-entry-submit" type="submit">
          Verder <Icon name="arrow-right" size={21} />
        </button>
      </form>
    </main>
  );
}

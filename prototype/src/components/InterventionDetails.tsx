import { Info } from "lucide-react";
import { appNameKey, SUGGESTED_CHECK_APPS } from "../lib/check";
import { dailyLimitOptions, type ChallengeConfig } from "../lib/challenges";
import type { GuidanceId, Intervention } from "../lib/interventions";
import { educationTopics } from "../lib/knowledge-topics";
import { KNOWLEDGE_PATH } from "../lib/navigation";
import { ChallengeOption } from "./ChallengeParts";
import { Icon } from "./Icon";

const digitalWellbeing = "https://support.google.com/android/answer/9346420?hl=nl";
const deviceGuides: Record<GuidanceId, { ios: string; android: string }> = {
  "screen-time": { ios: "https://support.apple.com/nl-nl/guide/iphone/iphb0c7313c9/ios", android: digitalWellbeing },
  grey: { ios: "https://support.apple.com/nl-nl/111773", android: digitalWellbeing },
  focus: { ios: "https://support.apple.com/nl-nl/105112", android: "https://support.google.com/android/answer/9069335?hl=nl" },
  airplane: { ios: "https://support.apple.com/nl-nl/108785", android: "https://support.google.com/android/answer/2651367?hl=nl" },
  uninstall: { ios: "https://support.apple.com/nl-nl/101550", android: "https://support.google.com/pixelphone/answer/13627402?hl=nl" },
};

export function InterventionEducation({ action }: { action: Intervention }) {
  const topic = educationTopics.find(({ id }) => id === action.knowledge);
  const guide = action.guidance ? deviceGuides[action.guidance] : undefined;
  return (
    <>
      {action.caution && <p className="challenge-caution"><Icon glyph={Info} /><span>{action.caution}</span></p>}
      {(action.why || topic) && (
        <details className="challenge-education">
          <summary>Waarom kan dit helpen?</summary>
          {action.why && <p>{action.why}</p>}
          {topic && <a href={`${KNOWLEDGE_PATH}?onderwerp=${topic.id}`} target="_blank" rel="noopener noreferrer">Lees in Kennis over {topic.title.toLocaleLowerCase("nl")}</a>}
        </details>
      )}
      {guide && (
        <details className="challenge-education">
          <summary>Hoe stel ik dit in?</summary>
          <p>De stappen kunnen verschillen per toestel en softwareversie. Raadpleeg de actuele handleiding van je toestel.</p>
          <ul className="challenge-list challenge-related">
            <li><a href={guide.ios} target="_blank" rel="noopener noreferrer">Handleiding voor iPhone</a></li>
            <li><a href={guide.android} target="_blank" rel="noopener noreferrer">Handleiding voor Android</a></li>
          </ul>
        </details>
      )}
      {action.tip && <details className="challenge-education"><summary>Een praktische tip</summary><p>{action.tip}</p></details>}
    </>
  );
}

type Values = Pick<ChallengeConfig, "appName" | "dailyMinutes" | "choiceId">;

export function InterventionOptions({ action, values, recorded, onChange }: {
  action: Intervention; values: Values; recorded: readonly string[]; onChange: (change: Partial<Values>) => void;
}) {
  const recordedKeys = new Set(recorded.map(appNameKey));
  const suggestions = SUGGESTED_CHECK_APPS.filter((name) => !recordedKeys.has(appNameKey(name)));
  const previous = values.appName && ![...recorded, ...suggestions].includes(values.appName) ? values.appName : undefined;
  return (
    <>
      {action.app && (
        <label className="work-field challenge-select">
          Welke app?
          <select value={values.appName ?? ""} onChange={(event) => onChange({ appName: event.target.value || undefined })}>
            <option value="">{action.app === "required" ? "Selecteer een app" : "Geen specifieke app"}</option>
            {previous && <option value={previous}>{previous}</option>}
            {recorded.length > 0 && <optgroup label="Uit jouw Check">
              {recorded.map((name) => <option key={name}>{name}</option>)}
            </optgroup>}
            {suggestions.length > 0 && <optgroup label="Apps uit de catalogus">
              {suggestions.map((name) => <option key={name}>{name}</option>)}
            </optgroup>}
          </select>
        </label>
      )}
      {action.dailyLimit && (
        <label className="work-field challenge-select">
          Hoeveel tijd per dag?
          <select value={values.dailyMinutes ?? ""} onChange={(event) => onChange({ dailyMinutes: Number(event.target.value) || undefined })}>
            <option value="">Kies een tijdslimiet</option>
            {dailyLimitOptions.map((minutes) => <option key={minutes} value={minutes}>{minutes} minuten</option>)}
          </select>
        </label>
      )}
      {action.choice && (
        <fieldset className="challenge-options challenge-timing">
          <legend>{action.choice.question}</legend>
          {action.choice.options.map(({ id, label }) => (
            <ChallengeOption name="challenge-intervention-choice" key={id} value={id}
              checked={values.choiceId === id} onChange={(choiceId) => onChange({ choiceId })}>{label}</ChallengeOption>
          ))}
        </fieldset>
      )}
    </>
  );
}

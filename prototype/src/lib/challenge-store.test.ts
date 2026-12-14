import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { getChallenges, reportSettingApplied, saveChallenge } from "./challenge-store";
import type { ChallengeConfig } from "./challenges";
import { getWellbeing, WELLBEING_KEY } from "./wellbeing";

const earlierLimit: ChallengeConfig = { strategy: "settings", situation: "anytime", actionId: "app-limit", extraActions: [] };
const configuredLimit = { ...earlierLimit, appName: "Instagram", dailyMinutes: 30 };

beforeEach(() => {
  const data = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
  });
});

afterEach(() => vi.unstubAllGlobals());

it("keeps app-limit commitments saved before app-specific configuration was introduced", () => {
  localStorage.setItem(WELLBEING_KEY, JSON.stringify({
    personalChallenges: [{ ...earlierLimit, id: "earlier", createdAt: 1, status: "active" }],
  }));
  expect(getChallenges(getWellbeing())[0].commitments).toEqual(["Ik stel tijdslimieten in voor apps."]);
  expect(() => saveChallenge("new", earlierLimit)).toThrow("Deze challenge is onvolledig.");
  saveChallenge("new", configuredLimit);
  expect(getWellbeing().personalChallenges).toHaveLength(2);
});

it("keeps a self-report with the same configuration and clears it when the limit changes", () => {
  saveChallenge("limit", configuredLimit);
  reportSettingApplied("limit", configuredLimit, true);
  const reportedAt = getWellbeing().personalChallenges?.[0].settingAppliedAt;
  expect(reportedAt).toEqual(expect.any(Number));
  saveChallenge("limit", configuredLimit, { edit: true });
  expect(getWellbeing().personalChallenges?.[0].settingAppliedAt).toBe(reportedAt);

  saveChallenge("limit", { ...configuredLimit, dailyMinutes: 45 }, { edit: true });
  expect(getWellbeing().personalChallenges?.[0].settingAppliedAt).toBeUndefined();
  expect(() => reportSettingApplied("limit", configuredLimit, true)).toThrow("Deze instelling is niet meer beschikbaar.");
});

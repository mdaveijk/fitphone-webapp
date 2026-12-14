import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getGoalActivity, goalStatement, goalThemes } from "./personal-goals";
import { getGoalSummaries, getLegacyGoals, getWellbeing, removeLegacyGoal, removePersonalGoal, savePersonalGoal, WELLBEING_KEY } from "./wellbeing";

describe("personal goal catalogue", () => {
  const walking = getGoalActivity("sport", "wandelen")!.activity;

  it("uses unique IDs and valid suggested answers", () => {
    const activities = goalThemes.flatMap(({ activities }) => activities);
    expect(new Set(goalThemes.map(({ id }) => id)).size).toBe(goalThemes.length);
    expect(new Set(activities.map(({ id }) => id)).size).toBe(activities.length);
    for (const { questions } of activities) {
      expect(new Set(questions.map(({ id }) => id)).size).toBe(questions.length);
      for (const question of questions) {
        expect(question.suggested.every((value) => question.options.includes(value))).toBe(true);
      }
    }
  });

  it.each([
    [1, 5, "Ik wil 1 dag per week 5 minuten wandelen."],
    [3, 30, "Ik wil 3 dagen per week 30 minuten wandelen."],
    [7, 90, "Ik wil elke dag 1,5 uur wandelen."],
  ])("formats Dutch frequency %s and duration %s", (daysPerWeek, durationMinutes, expected) => {
    expect(goalStatement(walking, { daysPerWeek, durationMinutes })).toBe(expected);
  });

  it("allows partial previews and rejects missing or unsupported answers for saving", () => {
    expect(goalStatement(walking, { daysPerWeek: 3 }, true)).toBe("Ik wil 3 dagen per week wandelen.");
    expect(goalStatement(walking, { daysPerWeek: 3 })).toBeNull();
    expect(goalStatement(walking, { daysPerWeek: 8, durationMinutes: 30 })).toBeNull();
    expect(goalStatement(walking, { daysPerWeek: 3, durationMinutes: 25 })).toBeNull();
  });

  it("uses frequency-only and bedtime templates where applicable", () => {
    const family = getGoalActivity("familie", "familie-bezoeken")!.activity;
    expect(family.questions.map(({ id }) => id)).toEqual(["daysPerWeek"]);
    expect(goalStatement(family, { daysPerWeek: 1 })).toBe("Ik wil 1 dag per week bij familie op bezoek gaan.");

    const sleep = getGoalActivity("slaap", "naar-bed")!.activity;
    expect(sleep.questions.map(({ id }) => id)).toEqual(["daysPerWeek", "bedtime"]);
    expect(goalStatement(sleep, { daysPerWeek: 7, durationMinutes: 30 })).toBeNull();
    expect(goalStatement(sleep, { daysPerWeek: 7, bedtime: 0 })).toBe("Ik wil elke dag om 00:00 uur naar bed gaan.");
  });
});

describe("personal goal persistence", () => {
  const legacy = { goals: ["Sport", "Anders", "Mijn oude doel"], customGoals: ["Mijn oude doel", "Inactief doel"], journal: {} };

  beforeEach(() => {
    const values = new Map([[WELLBEING_KEY, JSON.stringify(legacy)]]);
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
    });
  });

  afterEach(() => vi.unstubAllGlobals());

  it("round-trips structured goals alongside earlier data, edits by ID and removes one goal", () => {
    const saved = savePersonalGoal("sport", "wandelen", { daysPerWeek: 3, durationMinutes: 30, bedtime: 1200 });
    const first = saved.personalGoals![0];
    expect(first).toMatchObject({
      type: "activity", categoryId: "sport", activityId: "wandelen", answers: { daysPerWeek: 3, durationMinutes: 30 },
    });
    expect(first.answers).not.toHaveProperty("bedtime");
    savePersonalGoal("sport", "fietsen", { daysPerWeek: 7, durationMinutes: 60 });
    savePersonalGoal("sport", "wandelen", { daysPerWeek: 4, durationMinutes: 45 }, first.id);

    const loaded = getWellbeing();
    expect(loaded).toMatchObject(legacy);
    expect(loaded.personalGoals).toHaveLength(2);
    expect(loaded.personalGoals?.[0].id).toBe(first.id);
    expect(getGoalSummaries(loaded)).toEqual([
      "Ik wil 4 dagen per week 45 minuten wandelen.", "Ik wil elke dag 1 uur fietsen.", ...legacy.goals,
    ]);
    expect(getLegacyGoals(loaded)).toEqual([...legacy.goals, "Inactief doel"]);

    removePersonalGoal(first.id);
    expect(() => savePersonalGoal("sport", "wandelen", { daysPerWeek: 3, durationMinutes: 30 }, first.id)).toThrow();
    removeLegacyGoal("Mijn oude doel");
    expect(getWellbeing()).toMatchObject({
      goals: ["Sport", "Anders"], customGoals: ["Inactief doel"], personalGoals: [{ activityId: "fietsen" }], journal: {},
    });
  });

  it("rejects incomplete or unknown activities and leaves unreadable data intact", () => {
    expect(() => savePersonalGoal("sport", "wandelen", { daysPerWeek: 2 })).toThrow();
    expect(() => savePersonalGoal("sport", "eigen-doel", { daysPerWeek: 2 })).toThrow();
    expect(getWellbeing()).toEqual(legacy);
    localStorage.setItem(WELLBEING_KEY, "{");
    expect(() => savePersonalGoal("sport", "wandelen", { daysPerWeek: 2, durationMinutes: 15 })).toThrow();
    expect(localStorage.getItem(WELLBEING_KEY)).toBe("{");
  });
});

import { describe, expect, it } from "vitest";
import { parseStudyProgramChoice, summarizeStudyProgram } from "../../backend/clients/study-program";

describe("Maestro §8 — approved study programs", () => {
  it("intensive offers 1, 2 or 3 hours each Monday–Friday", () => {
    expect([1, 2, 3].map((hours) => summarizeStudyProgram(parseStudyProgramChoice({
      program: "intensivo", dailyHours: hours, saturday: false,
    })))).toEqual([
      { program: "intensivo", sessionsPerWeek: 5, weeklyMinutes: 300 },
      { program: "intensivo", sessionsPerWeek: 5, weeklyMinutes: 600 },
      { program: "intensivo", sessionsPerWeek: 5, weeklyMinutes: 900 },
    ]);
  });

  it("Saturday is optional and adds exactly one intensive day", () => {
    expect(summarizeStudyProgram({ program: "intensivo", dailyHours: 2, saturday: true }))
      .toEqual({ program: "intensivo", sessionsPerWeek: 6, weeklyMinutes: 720 });
  });

  it("intermediate runs three times a week for 1 or 2 hours", () => {
    expect(summarizeStudyProgram({ program: "intermedio", sessionHours: 1 }))
      .toEqual({ program: "intermedio", sessionsPerWeek: 3, weeklyMinutes: 180 });
    expect(summarizeStudyProgram({ program: "intermedio", sessionHours: 2 }))
      .toEqual({ program: "intermedio", sessionsPerWeek: 3, weeklyMinutes: 360 });
  });

  it("basic keeps two total weekly hours across one or two days", () => {
    expect(summarizeStudyProgram({ program: "basico", daysPerWeek: 1 }))
      .toEqual({ program: "basico", sessionsPerWeek: 1, weeklyMinutes: 120 });
    expect(summarizeStudyProgram({ program: "basico", daysPerWeek: 2 }))
      .toEqual({ program: "basico", sessionsPerWeek: 2, weeklyMinutes: 120 });
  });

  it("rejects schedules outside the approved hour and day choices", () => {
    for (const invalid of [
      { program: "intensivo", dailyHours: 4, saturday: false },
      { program: "intensivo", dailyHours: 1 },
      { program: "intermedio", sessionHours: 3 },
      { program: "basico", daysPerWeek: 3 },
      { program: "basico", daysPerWeek: 0 },
      { program: "unknown" },
      null,
    ]) expect(() => parseStudyProgramChoice(invalid)).toThrow("Invalid study program");
  });
});
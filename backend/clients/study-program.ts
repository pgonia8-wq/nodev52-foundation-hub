import type { StudyProgramChoice, StudyProgramSummary } from "../../contracts/v1/study-program";

/** Validate supplied choices without inventing a default, fee or entitlement. */
export function parseStudyProgramChoice(input: unknown): StudyProgramChoice {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("Invalid study program");
  }
  const value = input as Record<string, unknown>;
  if (value["program"] === "intensivo"
    && (value["dailyHours"] === 1 || value["dailyHours"] === 2 || value["dailyHours"] === 3)
    && typeof value["saturday"] === "boolean") {
    return { program: "intensivo", dailyHours: value["dailyHours"], saturday: value["saturday"] };
  }
  if (value["program"] === "intermedio"
    && (value["sessionHours"] === 1 || value["sessionHours"] === 2)) {
    return { program: "intermedio", sessionHours: value["sessionHours"] };
  }
  if (value["program"] === "basico"
    && (value["daysPerWeek"] === 1 || value["daysPerWeek"] === 2)) {
    return { program: "basico", daysPerWeek: value["daysPerWeek"] };
  }
  throw new Error("Invalid study program");
}

/** Maestro §8: workload includes practice, assessment and breaks, not continuous teaching. */
export function summarizeStudyProgram(input: StudyProgramChoice): StudyProgramSummary {
  const choice = parseStudyProgramChoice(input);
  switch (choice.program) {
    case "intensivo": {
      const sessionsPerWeek = choice.saturday ? 6 : 5;
      return { program: choice.program, sessionsPerWeek, weeklyMinutes: sessionsPerWeek * choice.dailyHours * 60 };
    }
    case "intermedio":
      return { program: choice.program, sessionsPerWeek: 3, weeklyMinutes: 3 * choice.sessionHours * 60 };
    case "basico":
      return { program: choice.program, sessionsPerWeek: choice.daysPerWeek, weeklyMinutes: 120 };
  }
}
/** Study rhythm only; never a subscription, entitlement or continuous teaching block. */
export type StudyProgramChoice =
  | { program: "intensivo"; dailyHours: 1 | 2 | 3; saturday: boolean }
  | { program: "intermedio"; sessionHours: 1 | 2 }
  | { program: "basico"; daysPerWeek: 1 | 2 };

export interface StudyProgramSummary {
  program: StudyProgramChoice["program"];
  sessionsPerWeek: number;
  weeklyMinutes: number;
}
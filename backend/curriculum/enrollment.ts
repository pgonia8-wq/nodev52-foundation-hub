/** Selection is independent of commercial rights and never activates an AI class. */
export interface EnrollmentPort {
  setSelection(studentId: string, subjectKey: string, selected: boolean): Promise<void>;
}

export async function selectSubject(port: EnrollmentPort, studentId: string, subjectKey: string, selected: boolean) {
  if (!studentId || !subjectKey) throw new Error("Student and subject are required");
  await port.setSelection(studentId, subjectKey, selected);
}
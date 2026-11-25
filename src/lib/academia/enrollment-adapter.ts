import { supabase } from "@/integrations/supabase/client";
import type { EnrollmentPort } from "../../../backend/curriculum/enrollment";

export const enrollmentAdapter: EnrollmentPort = {
  async setSelection(studentId, subjectKey, selected) {
    const { error } = await supabase.rpc("select_student_subject", { _student: studentId, _subject: subjectKey, _selected: selected });
    if (error) throw error;
  },
};
import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { readAll } from '@/lib/academia/read-all';
import type { StudyProgramChoice } from '../../../contracts/v1/study-program';
import { parseStudyProgramChoice } from '../../../backend/clients/study-program';
export function workspaceOptions(userId: string) {
 return queryOptions({ queryKey: ['student-workspace', userId], queryFn: async () => {
 const [students, subjects, selections, aliases, plans, contracts] = await Promise.all([
 readAll((a,b) => supabase.from('student_profiles').select('id,display_name,country,level,declared_grade,owner_user_id,birth_date').order('id').range(a,b)),
 readAll((a,b) => supabase.from('subjects').select('id,stable_key,name,level,version').eq('status','published').order('stable_key').order('version').range(a,b)),
 readAll((a,b) => supabase.from('subject_enrollments').select('*').order('student_id').order('subject_stable_key').range(a,b)),
 readAll((a,b) => supabase.from('subject_aliases').select('subject_stable_key,country,locale,alias').order('id').range(a,b)),
 readAll((a,b) => supabase.from('student_study_plans').select('*').order('student_id').order('subject_stable_key').range(a,b)),
 readAll((a,b) => supabase.from('subscription_contracts').select('*').order('accepted_at').range(a,b)),
 ]);
 const latest = new Map<string, typeof subjects[number]>(); for (const s of subjects) latest.set(s.stable_key,s);
 return {students,subjects:[...latest.values()],selections,aliases,plans:plans.map(p=>({...p,choice:parseStudyProgramChoice(p.choice)})),contracts};
 }});
}
export function tariffOptions(country: string) { return queryOptions({ queryKey: ['current-tariffs',country], queryFn: async () => { const {data,error}=await supabase.rpc('tariff_current',{_country:country}); if(error) throw error; return data ?? []; } }); }
export async function saveProgram(student: string, subject: string, choice: StudyProgramChoice) { const {error}=await supabase.rpc('study_plan_save',{_student:student,_subject:subject,_choice:{...parseStudyProgramChoice(choice)}}); if(error) throw error; }

import { defineTool, ToolError } from '@lovable.dev/mcp-js';
import { z } from 'zod';
import { supabaseForUser } from '../supabase';

export default defineTool({
  name: 'list_my_students', title: 'Consultar mis estudiantes',
  description: 'Lista perfiles educativos creados por tu cuenta, sin fechas de nacimiento, conversaciones ni notas; pagina con offset.',
  inputSchema: { offset: z.number().int().min(0).max(1000000).default(0).describe('Número de perfiles anteriores que se omiten; cada página contiene hasta 50.') },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ offset }, ctx) => {
    const client = supabaseForUser(ctx);
    const { data, error } = await client.from('student_profiles').select('id,display_name,level,declared_grade,country,locale').eq('created_by', ctx.getUserId()).order('id').range(offset, offset + 49);
    if (error) throw new ToolError('No se pudieron consultar tus perfiles educativos con sus permisos actuales.');
    return { content: [{ type: 'text', text: data?.length ? JSON.stringify(data) : 'No hay perfiles educativos propios en esta página.' }] };
  },
});
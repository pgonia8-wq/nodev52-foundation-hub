import { defineTool, ToolError } from '@lovable.dev/mcp-js';
import { supabaseForUser } from '../supabase';

export default defineTool({
  name: 'get_my_account', title: 'Consultar mi cuenta NODEV52',
  description: 'Consulta nombre, país, idioma y estado del registro de la cuenta que autorizó esta conexión.',
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_input, ctx) => {
    const client = supabaseForUser(ctx);
    const { data, error } = await client.from('profiles').select('display_name,country,locale,account_type,onboarded').eq('id', ctx.getUserId()).maybeSingle();
    if (error) throw new ToolError('No se pudo consultar tu cuenta con sus permisos actuales.');
    return { content: [{ type: 'text', text: data ? JSON.stringify(data) : 'Tu cuenta aún no tiene perfil registrado.' }] };
  },
});
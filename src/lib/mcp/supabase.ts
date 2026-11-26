import { createClient } from '@supabase/supabase-js';
import { ToolError, type ToolContext } from '@lovable.dev/mcp-js';

// Lazy runtime reads: manifest extraction must not depend on credentials.
function configuration() {
  const url = process.env['SUPABASE_URL'] ?? import.meta.env['VITE_SUPABASE_URL'];
  let key = process.env['SUPABASE_PUBLISHABLE_KEY'] ?? import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY'];
  if (!key && process.env['SUPABASE_PUBLISHABLE_KEYS']) {
    try {
      const keys: unknown = JSON.parse(process.env['SUPABASE_PUBLISHABLE_KEYS']);
      if (keys && typeof keys === 'object') key = Object.values(keys).find((v): v is string => typeof v === 'string' && v.startsWith('sb_publishable_'));
    } catch { /* Continue to legacy publishable key. */ }
  }
  key ??= process.env['SUPABASE_ANON_KEY'] ?? import.meta.env['VITE_SUPABASE_ANON_KEY'];
  if (!url || !key) throw new ToolError('La conexión de datos no está configurada.');
  return { url, key };
}

export function supabaseForUser(ctx: ToolContext) {
  const token = ctx.getToken();
  if (!token || !ctx.getUserId()) throw new ToolError('Debes autorizar la conexión con tu cuenta.');
  const { url, key } = configuration();
  return createClient(url, key, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
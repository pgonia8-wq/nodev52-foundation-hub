import { createOpenAI } from '@ai-sdk/openai';
import { Output, streamText } from 'ai';
import { z } from 'zod';
import { ProviderError, type TeacherProvider } from '../../../backend/ai-teacher/provider';

const schema = z.object({ reply: z.string(), signal: z.object({ kind: z.enum(['ninguna', 'fuera_de_programa', 'posible_peligro']), rationale: z.string() }) });

/** Adaptador Lovable AI Gateway. Clave solo en servidor. */
export function lovableProvider(apiKey: string, model = 'openai/gpt-6.1-sol'): TeacherProvider {
  return {
    name: 'lovable', model,
    async generate(instructions, messages, signal) {
      let runId: string | undefined; let status = 0;
      const provider = createOpenAI({
        baseURL: 'https://ai.gateway.lovable.dev/v1', apiKey,
        headers: { 'Lovable-API-Key': apiKey, 'X-Lovable-AIG-SDK': 'vercel-ai-sdk' },
        fetch: async (input, init) => { const h = new Headers(init?.headers); if (runId) h.set('X-Lovable-AIG-Run-ID', runId); const r = await fetch(input, { ...init, headers: h }); runId ??= r.headers.get('X-Lovable-AIG-Run-ID') ?? undefined; status = r.status; return r; },
      });
      try {
        const result = streamText({
          model: provider.responses(model), instructions, messages, maxRetries: 0, output: Output.object({ schema }),
          ...(signal ? { abortSignal: signal } : {}),
          providerOptions: { openai: { forceReasoning: true, reasoningEffort: 'low', reasoningSummary: 'auto', store: false, include: ['reasoning.encrypted_content'] } },
        });
        if ((await result.finishReason) === 'content-filter') return { output: { reply: '', signal: { kind: 'fuera_de_programa', rationale: 'El filtro de contenido del proveedor rechazó el mensaje.' } }, refused: true, ...(runId ? { runId } : {}) };
        const output = await result.output; const usage = await result.usage;
        return { output, ...(runId ? { runId } : {}), ...(usage.inputTokens != null ? { inputTokens: usage.inputTokens } : {}), ...(usage.outputTokens != null ? { outputTokens: usage.outputTokens } : {}) };
      } catch (e) {
        const s = (e as { statusCode?: number }).statusCode ?? (status >= 400 ? status : 500);
        throw new ProviderError(s, e instanceof Error ? e.message : 'provider error');
      }
    },
  };
}

import { createOpenAI } from '@ai-sdk/openai';
import { Output, streamText } from 'ai';
import { z } from 'zod';
import { ProviderError, type TeacherProvider } from '../../../backend/ai-teacher/provider';
import { createLovableAiGatewayRunIdFetch } from './run-id.server.ts';

const schema = z.object({ signal: z.object({ kind: z.enum(['ninguna', 'fuera_de_programa', 'posible_peligro']), priority: z.enum(['normal', 'revision', 'emergencia']), rationale: z.string() }), reply: z.string() });

/** Adaptador Lovable AI Gateway. Clave solo en servidor. */
export function lovableProvider(apiKey: string, model = 'openai/gpt-6.1-sol'): TeacherProvider {
  return {
    name: 'lovable', model,
    async generate(instructions, messages, signal, onPartial) {
      const correlation = createLovableAiGatewayRunIdFetch(); let status = 0;
      const provider = createOpenAI({
        baseURL: 'https://ai.gateway.lovable.dev/v1', apiKey,
        headers: { 'Lovable-API-Key': apiKey, 'X-Lovable-AIG-SDK': 'vercel-ai-sdk' },
        fetch: async (input, init) => {
          const r = await correlation.fetch(input, init); status = r.status;
          if (!r.ok) {
            const body = await r.clone().json().catch(() => null) as { message?: string; error?: { message?: string } } | null;
            throw new ProviderError(r.status, body?.message ?? body?.error?.message ?? 'El proveedor de IA rechazó la solicitud.');
          }
          return r;
        },
      });
      try {
        const result = streamText({
          model: provider.responses(model), instructions, messages, maxRetries: 0, output: Output.object({ schema }),
          ...(signal ? { abortSignal: signal } : {}),
          providerOptions: { openai: { forceReasoning: true, reasoningEffort: 'low', reasoningSummary: 'auto', store: false, include: ['reasoning.encrypted_content'] } },
        });
        // Solo se muestra texto parcial después de la clasificación inicial sin riesgo.
        for await (const partial of result.partialOutputStream) {
          if (partial.signal?.kind === 'ninguna' && partial.signal.priority === 'normal' && typeof partial.reply === 'string') onPartial?.(partial.reply);
        }
        const runId = correlation.getRunId();
        if ((await result.finishReason) === 'content-filter') return { output: { reply: '', signal: { kind: 'fuera_de_programa', rationale: 'El filtro de contenido del proveedor rechazó el mensaje.' } }, refused: true, ...(runId ? { runId } : {}) };
        const output = await result.output; const usage = await result.usage;
        if (!output.reply.trim()) throw new ProviderError(422, 'El proveedor no devolvió una respuesta utilizable.');
        return { output, ...(runId ? { runId } : {}), ...(usage.inputTokens != null ? { inputTokens: usage.inputTokens } : {}), ...(usage.outputTokens != null ? { outputTokens: usage.outputTokens } : {}) };
      } catch (e) {
        if (signal?.aborted) throw new ProviderError(499, 'Solicitud detenida.');
        if (e instanceof ProviderError) throw e;
        const s = (e as { statusCode?: number }).statusCode ?? (status >= 400 ? status : 500);
        throw new ProviderError(s, e instanceof Error ? e.message : 'provider error');
      }
    },
  };
}

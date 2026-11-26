import { Output, streamText } from 'ai';
import { z } from 'zod';
import { ProviderError, type TeacherProvider } from '../../../backend/ai-teacher/provider';
import { buildModel, DEFAULT_SETTINGS, type ProviderSettings } from './provider-config.server';

const schema = z.object({ signal: z.object({ kind: z.enum(['ninguna', 'fuera_de_programa', 'posible_peligro']), priority: z.enum(['normal', 'revision', 'emergencia']), rationale: z.string() }), reply: z.string() });

/** Adaptador portable (Lovable AI, OpenAI u OpenAI compatible). Clave solo en servidor. */
export function lovableProvider(apiKey: string, model = 'openai/gpt-6.1-sol', settings: ProviderSettings = DEFAULT_SETTINGS): TeacherProvider {
  return {
    name: settings.kind, model,
    async generate(instructions, messages, signal, onPartial) {
      let status = 0;
      const built = buildModel(settings, apiKey, model, async (r) => {
        status = r.status;
        if (!r.ok) {
          const body = await r.clone().json().catch(() => null) as { message?: string; error?: { message?: string } } | null;
          throw new ProviderError(r.status, body?.message ?? body?.error?.message ?? 'El proveedor de IA rechazó la solicitud.');
        }
      });
      try {
        const result = streamText({
          model: built.model, ...(built.usesResponses ? { instructions } : { system: instructions }), messages, maxRetries: 0, output: Output.object({ schema }),
          ...(signal ? { abortSignal: signal } : {}),
          ...(built.usesResponses ? { providerOptions: { openai: { forceReasoning: true, reasoningEffort: 'low', reasoningSummary: 'auto', store: false, include: ['reasoning.encrypted_content'] } } } : {}),
        });
        // Solo se muestra texto parcial después de la clasificación inicial sin riesgo.
        for await (const partial of result.partialOutputStream) {
          if (partial.signal?.kind === 'ninguna' && partial.signal.priority === 'normal' && typeof partial.reply === 'string') onPartial?.(partial.reply);
        }
        const runId = built.runId();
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

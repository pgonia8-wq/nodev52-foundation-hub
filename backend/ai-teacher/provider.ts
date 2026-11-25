/** Puerto de proveedor IA: cualquier adaptador (Lovable, OpenAI, otro) implementa esta interfaz. */
export type ProviderMessage = { role: 'user' | 'assistant'; content: string };
export type ProviderOutput = { reply: string; signal: { kind: 'ninguna' | 'fuera_de_programa' | 'posible_peligro'; rationale: string; priority?: 'normal' | 'revision' | 'emergencia' } };
export type ProviderResult = { output: ProviderOutput; runId?: string; inputTokens?: number; outputTokens?: number; refused?: true };
export class ProviderError extends Error { constructor(public status: number, message: string) { super(message); } }
export interface TeacherProvider { readonly name: string; readonly model: string; generate(instructions: string, messages: ProviderMessage[], signal?: AbortSignal, onPartial?: (reply: string) => void): Promise<ProviderResult> }

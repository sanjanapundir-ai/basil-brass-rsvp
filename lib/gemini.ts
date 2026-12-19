import { z } from 'zod';
import { recordError } from './telemetry';

/**
 * Google Gemini, used when GEMINI_API_KEY is set (and ANTHROPIC_API_KEY is not).
 * Plain REST calls to the Generative Language API, so no extra package is needed.
 * GEMINI_MODEL picks the model; it defaults to Google's "latest Flash-Lite" alias, which answers in about a second on the free tier.
 */

export const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-flash-lite-latest';
const BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

export interface NeutralTool<S extends z.ZodTypeAny = z.ZodTypeAny> {
  name: string;
  description: string;
  inputSchema: S;
  run: (input: z.infer<S>) => Promise<string>;
}

type Part = { text?: string; functionCall?: { name: string; args?: Record<string, unknown> }; [k: string]: unknown };
type Content = { role: 'user' | 'model'; parts: Part[] };

const KEEP = new Set(['type', 'description', 'properties', 'required', 'enum', 'items', 'minimum', 'maximum', 'minItems', 'maxItems', 'nullable', 'format']);

/** Converts a zod schema to the OpenAPI subset Gemini accepts for function parameters. */
export function geminiSchema(schema: z.ZodTypeAny): Record<string, unknown> {
  const clean = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(clean);
    if (!node || typeof node !== 'object') return node;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
      if (!KEEP.has(k)) continue;
      if (k === 'properties') {
        out.properties = Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([p, s]) => [p, clean(s)]));
      } else out[k] = k === 'items' ? clean(v) : v;
    }
    if (out.type === 'integer' && typeof out.maximum === 'number' && out.maximum > 1e12) delete out.maximum;
    if (typeof out.minimum === 'number' && out.minimum < -1e12) delete out.minimum;
    return out;
  };
  const json = clean(z.toJSONSchema(schema, { io: 'input' })) as Record<string, unknown>;
  if (json.type === 'object' && json.properties && !Object.keys(json.properties as object).length) delete json.properties;
  return json;
}

/** The key as saved, tolerating stray spaces; refuses (without echoing it) if it is not one single key. */
export function geminiKey(): string {
  const parts = (process.env.GEMINI_API_KEY ?? '').split(/\s+/).filter(Boolean);
  const unique = [...new Set(parts)];
  if (unique.length !== 1) {
    throw new Error(
      unique.length ? `GEMINI_API_KEY holds ${unique.length} different values; save exactly one key in Vercel.` : 'GEMINI_API_KEY is empty.',
    );
  }
  return unique[0];
}

async function call(body: unknown, timeoutMs: number): Promise<{ candidates?: { content?: Content; finishReason?: string }[]; promptFeedback?: { blockReason?: string } }> {
  const res = await fetch(`${BASE}/${encodeURIComponent(GEMINI_MODEL)}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': geminiKey() },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) {
    const err = new Error(`Gemini responded ${res.status}: ${(await res.text()).slice(0, 300)}`) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return res.json();
}

/** One structured answer matching `schema`, or null if Gemini blocked or returned nothing usable. */
export async function geminiJson<S extends z.ZodTypeAny>(system: string, user: string, schema: S): Promise<z.infer<S> | null> {
  const data = await call(
    {
      systemInstruction: { parts: [{ text: system }] },
      contents: [{ role: 'user', parts: [{ text: user }] }],
      generationConfig: { responseMimeType: 'application/json', responseSchema: geminiSchema(schema), temperature: 0 },
    },
    45_000,
  );
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? '';
  if (!text) return null;
  const parsed = schema.safeParse(JSON.parse(text));
  return parsed.success ? parsed.data : null;
}

/** Runs a tool-using conversation until Gemini answers in text. Returns its final text ('' if blocked). */
export async function geminiAgent(opts: {
  system: string;
  messages: { role: 'user' | 'assistant'; content: string }[];
  tools: NeutralTool[];
  maxIterations?: number;
}): Promise<{ text: string; blocked: boolean }> {
  const contents: Content[] = opts.messages.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] }));
  const declarations = opts.tools.map((t) => ({ name: t.name, description: t.description, parameters: geminiSchema(t.inputSchema) }));
  for (let i = 0; i < (opts.maxIterations ?? 10); i++) {
    const data = await call(
      {
        systemInstruction: { parts: [{ text: opts.system }] },
        contents,
        tools: [{ functionDeclarations: declarations }],
      },
      50_000,
    );
    const cand = data.candidates?.[0];
    if (!cand?.content?.parts?.length) {
      return { text: '', blocked: Boolean(data.promptFeedback?.blockReason || cand?.finishReason === 'SAFETY') };
    }
    // Keep the model's turn exactly as sent (it may carry thought signatures Gemini needs back).
    contents.push({ role: 'model', parts: cand.content.parts });
    const calls = cand.content.parts.filter((p) => p.functionCall);
    if (!calls.length) {
      return { text: cand.content.parts.map((p) => p.text ?? '').join('').trim(), blocked: false };
    }
    const responses: Part[] = [];
    for (const p of calls) {
      const { name, args } = p.functionCall!;
      const tool = opts.tools.find((t) => t.name === name);
      let result: string;
      try {
        if (!tool) throw new Error(`Unknown tool ${name}`);
        const input = tool.inputSchema.safeParse(args ?? {});
        if (!input.success) throw new Error(`Invalid input for ${name}: ${input.error.message.slice(0, 300)}`);
        result = await tool.run(input.data);
      } catch (err) {
        recordError('ai.gemini.tool', err);
        result = `Error: ${err instanceof Error ? err.message : String(err)}`;
      }
      responses.push({ functionResponse: { name, response: { result } } });
    }
    contents.push({ role: 'user', parts: responses });
  }
  return { text: 'I looked into this but ran out of steps. Try a narrower question.', blocked: false };
}

/** A quick health check: lists usable Flash models and times a one-word answer. Never returns the key. */
export async function geminiDiagnose(model = GEMINI_MODEL): Promise<Record<string, unknown>> {
  const out: Record<string, unknown> = { model };
  try {
    const key = geminiKey();
    const list = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', {
      headers: { 'x-goog-api-key': key },
      signal: AbortSignal.timeout(15_000),
    });
    out.listStatus = list.status;
    if (list.ok) {
      const data = (await list.json()) as { models?: { name: string; supportedGenerationMethods?: string[] }[] };
      out.flashModels = (data.models ?? [])
        .filter((m) => /flash/.test(m.name) && m.supportedGenerationMethods?.includes('generateContent'))
        .map((m) => m.name.replace('models/', ''));
    }
    const started = Date.now();
    const res = await fetch(`${BASE}/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: 'Reply with the single word OK.' }] }] }),
      signal: AbortSignal.timeout(20_000),
    });
    out.pingStatus = res.status;
    out.pingMs = Date.now() - started;
    const body = await res.text();
    out.pingBody = body.slice(0, 400);
  } catch (err) {
    out.error = err instanceof Error ? err.message : String(err);
  }
  const { redactSecrets } = await import('./telemetry');
  return JSON.parse(redactSecrets(JSON.stringify(out)));
}

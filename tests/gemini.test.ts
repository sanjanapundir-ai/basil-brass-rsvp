import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { geminiAgent, geminiJson, geminiSchema } from '../lib/gemini';

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

const reply = (parts: unknown[]) => new Response(JSON.stringify({ candidates: [{ content: { role: 'model', parts } }] }), { status: 200 });

describe('Gemini', () => {
  it('turns zod schemas into the parameter format Gemini accepts', () => {
    const s = geminiSchema(z.object({ event_id: z.string().describe('ID'), offset: z.number().int().min(0).optional(), status: z.enum(['A', 'B']).optional() }));
    expect(s).toEqual({
      type: 'object',
      properties: { event_id: { type: 'string', description: 'ID' }, offset: { type: 'integer', minimum: 0 }, status: { type: 'string', enum: ['A', 'B'] } },
      required: ['event_id'],
    });
    expect(JSON.stringify(s)).not.toMatch(/\$schema|additionalProperties/);
    expect(geminiSchema(z.object({}))).toEqual({ type: 'object' });
  });

  it('runs tools until the model answers, sending the key in a header', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'test-key');
    const bodies: any[] = [];
    const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
      bodies.push(JSON.parse(String(init.body)));
      expect((init.headers as Record<string, string>)['x-goog-api-key']).toBe('test-key');
      return bodies.length === 1
        ? reply([{ functionCall: { name: 'count', args: { word: 'basil' } }, thoughtSignature: 'sig1' }])
        : reply([{ text: 'There are 5 letters.' }]);
    });
    vi.stubGlobal('fetch', fetchMock);
    const run = vi.fn(async ({ word }: { word: string }) => String(word.length));
    const out = await geminiAgent({
      system: 'sys',
      messages: [{ role: 'user', content: 'How long is basil?' }],
      tools: [{ name: 'count', description: 'Counts letters', inputSchema: z.object({ word: z.string() }), run } as any],
    });
    expect(out).toEqual({ text: 'There are 5 letters.', blocked: false });
    expect(run).toHaveBeenCalledWith({ word: 'basil' });
    const second = bodies[1].contents;
    expect(second[1]).toEqual({ role: 'model', parts: [{ functionCall: { name: 'count', args: { word: 'basil' } }, thoughtSignature: 'sig1' }] });
    expect(second[2].parts[0].functionResponse).toEqual({ name: 'count', response: { result: '5' } });
  });

  it('reads structured JSON answers and rejects ones that do not fit', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => reply([{ text: '{"intent":"ATTEND","n":2}' }])));
    expect(await geminiJson('s', 'u', z.object({ intent: z.string(), n: z.number() }))).toEqual({ intent: 'ATTEND', n: 2 });
    vi.stubGlobal('fetch', vi.fn(async () => reply([{ text: '{"intent":5}' }])));
    expect(await geminiJson('s', 'u', z.object({ intent: z.string() }))).toBeNull();
  });

  it('reports API errors with the status', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('quota', { status: 429 })));
    await expect(geminiJson('s', 'u', z.object({}))).rejects.toMatchObject({ status: 429 });
  });
});

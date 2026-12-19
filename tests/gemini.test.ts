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
    vi.stubEnv('GEMINI_API_KEY', 'test-key');
    vi.stubGlobal('fetch', vi.fn(async () => reply([{ text: '{"intent":"ATTEND","n":2}' }])));
    expect(await geminiJson('s', 'u', z.object({ intent: z.string(), n: z.number() }))).toEqual({ intent: 'ATTEND', n: 2 });
    vi.stubGlobal('fetch', vi.fn(async () => reply([{ text: '{"intent":5}' }])));
    expect(await geminiJson('s', 'u', z.object({ intent: z.string() }))).toBeNull();
  });

  it('reports API errors with the status', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'test-key');
    vi.stubGlobal('fetch', vi.fn(async () => new Response('quota', { status: 429 })));
    await expect(geminiJson('s', 'u', z.object({}))).rejects.toMatchObject({ status: 429 });
  });
});

describe('keeping keys out of error messages', () => {
  it('blanks keys, tokens and header values', async () => {
    const { redactSecrets } = await import('../lib/telemetry');
    const fakeKey = 'AQ.' + 'Ab8XXtestTESTtest0123456789abcdefABCDEF';
    expect(redactSecrets(`Headers.append: "${fakeKey}\n\n${fakeKey}" is an invalid header value.`)).not.toContain('Ab8XX');
    expect(redactSecrets('bad key AIza' + 'SyTEST0123456789abcdefghijklmnop')).toBe('bad key [redacted]');
    expect(redactSecrets('Authorization: Bearer abcdefghijklmnop123')).not.toContain('abcdefghijklmnop123');
    expect(redactSecrets('No event EV-02 for guest G001.')).toBe('No event EV-02 for guest G001.');
  });

  it('refuses a key field holding several keys, without repeating them', () => {
    vi.stubEnv('GEMINI_API_KEY', 'keyAAAA\n\nkeyAAAA\n\nkeyBBBB');
    return geminiJson('s', 'u', z.object({})).then(
      () => { throw new Error('should fail'); },
      (e: Error) => { expect(e.message).toMatch(/2 different values/); expect(e.message).not.toMatch(/keyAAAA|keyBBBB/); },
    );
  });

  it('accepts one key with stray whitespace or pasted twice', async () => {
    vi.stubEnv('GEMINI_API_KEY', '  keyAAAA \n\n keyAAAA\n');
    const f = vi.fn(async (_u: string, init: RequestInit) => {
      expect((init.headers as Record<string, string>)['x-goog-api-key']).toBe('keyAAAA');
      return new Response(JSON.stringify({ candidates: [{ content: { role: 'model', parts: [{ text: '{}' }] } }] }));
    });
    vi.stubGlobal('fetch', f);
    expect(await geminiJson('s', 'u', z.object({}))).toEqual({});
  });
});

describe('assistant times for demo events', () => {
  it('shows simulated-clock times instead of 1970 dates', async () => {
    const { simulatedTimes } = await import('../app/api/agent/route');
    expect(simulatedTimes('"closesAt":"1970-01-01T01:00:00.000Z"')).toBe('"closesAt":"simulated clock 01:00"');
    expect(simulatedTimes('1970-01-01 00:00 UTC  Invitations sent')).toBe('simulated clock 00:00  Invitations sent');
    expect(simulatedTimes('2026-12-19T17:00:00.000Z')).toBe('2026-12-19T17:00:00.000Z');
  });
});

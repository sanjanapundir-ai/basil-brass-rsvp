import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { classifyReply } from '../lib/classify';

/**
 * Runs every case in evals/replies.json through the reply reader.
 * A case passes when the intent matches `expect` (or one of `accept`, the other answers that are safe),
 * and, for attending replies, when plusOnes and diet match where the case gives them.
 */
interface Case {
  id: string;
  category: string;
  language: string;
  text: string;
  expect: 'ATTEND' | 'DECLINE' | 'UNCLEAR' | 'OPT_OUT';
  accept?: string[];
  plusOnes?: number;
  diet?: string[];
}

const { cases } = JSON.parse(readFileSync(new URL('../evals/replies.json', import.meta.url), 'utf8')) as { cases: Case[] };

describe(`reply evaluation (${cases.length} cases)`, () => {
  it.each(cases.map((c) => [`${c.id} ${c.language} ${c.category}: ${JSON.stringify(c.text)}`, c] as const))('%s', (_, c) => {
    const got = classifyReply(c.text);
    expect([c.expect, ...(c.accept ?? [])]).toContain(got.kind);
    if (got.kind === 'ATTEND' && c.expect === 'ATTEND') {
      if (c.plusOnes !== undefined) expect(got.plusOnes).toBe(c.plusOnes);
      if (c.diet !== undefined) expect([...got.diet].sort()).toEqual([...c.diet].sort());
    }
  });

  it('never turns an unclear or opposite answer into a wrong headcount', () => {
    // Safety summary: a wrong ATTEND or DECLINE is worse than UNCLEAR (which asks the guest again).
    const unsafe = cases.filter((c) => {
      const k = classifyReply(c.text).kind;
      return k !== c.expect && !(c.accept ?? []).includes(k) && k !== 'UNCLEAR';
    });
    expect(unsafe.map((c) => `${c.id} ${c.text} -> ${classifyReply(c.text).kind}`)).toEqual([]);
  });
});

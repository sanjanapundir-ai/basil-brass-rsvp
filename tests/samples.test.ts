import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { validateRoster } from '../lib/roster';
import manifest from '../public/samples/manifest.json';

const dir = path.join(__dirname, '..', 'public', 'samples');
const load = (file: string) => readFileSync(path.join(dir, file));

describe('test sheets on the dashboard', () => {
  for (const item of manifest.files.filter((f) => f.kind === 'roster')) {
    it(`${item.file} is accepted`, () => {
      const r = validateRoster(load(item.file));
      expect(r.ok, JSON.stringify(r)).toBe(true);
    });
  }

  for (const item of manifest.files.filter((f) => f.kind === 'invalid')) {
    it(`${item.file} is rejected`, () => {
      const r = validateRoster(load(item.file));
      expect(r.ok).toBe(false);
    });
  }

  it('the messy roster normalises VIP values and ignores blank rows', () => {
    const r = validateRoster(load('roster-ev-05-edge-cases.xlsx'));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.roster.guests.filter((g) => g.vip).length).toBeGreaterThan(0);
      expect(r.roster.guests.every((g) => typeof g.vip === 'boolean')).toBe(true);
    }
  });
});

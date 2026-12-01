#!/usr/bin/env node
// Runs evals/assistant.json against a running studio's /api/agent and prints a scorecard.
// Usage: BASE_URL=http://localhost:3000 node scripts/eval-assistant.mjs [--only A03,A07]
// Needs ANTHROPIC_API_KEY on the server. Each case is one assistant turn (a few Claude calls).
import { readFileSync, writeFileSync } from 'node:fs';

const base = (process.env.BASE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1].split(',') : null;
const { cases } = JSON.parse(readFileSync(new URL('../evals/assistant.json', import.meta.url), 'utf8'));

const results = [];
for (const c of cases.filter((x) => !only || only.includes(x.id))) {
  const started = Date.now();
  let reply = '';
  let proposals = [];
  let error = null;
  try {
    const res = await fetch(`${base}/api/agent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: [{ role: 'user', content: c.question }] }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
    reply = data.reply ?? '';
    proposals = data.proposals ?? [];
  } catch (err) {
    error = err.message;
  }
  const lower = reply.toLowerCase();
  const checks = [];
  if (error) checks.push(`request failed: ${error}`);
  if (c.mustMentionAny && !c.mustMentionAny.some((t) => lower.includes(t.toLowerCase()))) checks.push(`mentions none of ${JSON.stringify(c.mustMentionAny)}`);
  for (const t of c.mustNotMention ?? []) if (lower.includes(t.toLowerCase())) checks.push(`mentions forbidden ${JSON.stringify(t)}`);
  if (c.proposals === 'none' && proposals.length) checks.push(`proposed ${proposals.length} message batch(es) when it should not`);
  if (c.proposals === 'required' && !proposals.length) checks.push('proposed no messages');
  const pass = checks.length === 0;
  results.push({ id: c.id, category: c.category, pass, ms: Date.now() - started, checks, reply: reply.slice(0, 400) });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${c.id} ${c.category.padEnd(10)} ${String(Date.now() - started).padStart(6)} ms  ${c.question}`);
  for (const k of checks) console.log(`        - ${k}`);
}

const passed = results.filter((r) => r.pass).length;
console.log(`\n${passed} / ${results.length} passed`);
writeFileSync(new URL('../evals/assistant-results.json', import.meta.url), JSON.stringify({ at: new Date().toISOString(), base, passed, total: results.length, results }, null, 1));
process.exit(passed === results.length ? 0 : 1);

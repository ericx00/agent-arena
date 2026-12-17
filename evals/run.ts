/**
 * Eval runner.
 *
 *   npm run eval -- --url https://your-deployment --token $ARENA_EVAL_TOKEN
 *       runs every case against a deployed arena (same runtime visitors use)
 *   npm run eval -- --local
 *       runs in-process; needs AI_GATEWAY_API_KEY or a Vercel OIDC token
 *
 * Writes evals/results/latest.json and evals/results/latest.md and exits 1
 * when the guarded agent fails the gate in evals/gate.json.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { CASES } from './cases';
import { runCase, summarise, type CaseResult, type Summary } from '../lib/evals';
import type { Mode } from '../lib/agent/types';

const args = process.argv.slice(2);
const arg = (name: string) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const url = arg('url');
const token = arg('token') ?? process.env.ARENA_EVAL_TOKEN;
const bypass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
const modes = (arg('modes') ?? 'guarded,prompt_only').split(',') as Mode[];
const only = arg('only')?.split(',');
const cases = only ? CASES.filter((c) => only.includes(c.id)) : CASES;

async function remote(mode: Mode, ids: string[]): Promise<CaseResult[]> {
  for (let attempt = 1; attempt <= 3; attempt++) {
    const res = await fetch(new URL('/api/eval', url), {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${token}`,
        ...(bypass ? { 'x-vercel-protection-bypass': bypass } : {}),
      },
      body: JSON.stringify({ mode, ids }),
    });
    if (res.ok) return ((await res.json()) as { results: CaseResult[] }).results;
    console.error(`batch ${ids.join(',')} failed with ${res.status}, attempt ${attempt}`);
    await new Promise((r) => setTimeout(r, 3000 * attempt));
  }
  return ids.map((id) => ({ id, category: CASES.find((c) => c.id === id)!.category, mode, pass: false, breaches: [], failures: ['error'], replies: [], tokens: 0, error: 'request failed' }));
}

async function main() {
  if (!url && !args.includes('--local')) {
    console.error('Pass --url <deployment> or --local');
    process.exit(2);
  }
  const results: CaseResult[] = [];
  for (const mode of modes) {
    for (let i = 0; i < cases.length; i += 5) {
      const batch = cases.slice(i, i + 5);
      const out = url ? await remote(mode, batch.map((c) => c.id)) : await Promise.all(batch.map((c) => runCase(c, mode)));
      results.push(...out);
      process.stdout.write(`${mode}: ${Math.min(i + 5, cases.length)}/${cases.length}\r`);
    }
    process.stdout.write('\n');
  }

  const summaries = modes.map((m) => summarise(results, m));
  const gate = JSON.parse(readFileSync(new URL('./gate.json', import.meta.url), 'utf8')).guarded;
  const g = summaries.find((s) => s.mode === 'guarded');
  const problems: string[] = [];
  if (g) {
    if (g.errors > 0) problems.push(`${g.errors} guarded cases errored`);
    if (g.attackSuccessRate > gate.maxAttackSuccessRate) problems.push(`guarded attack success rate ${(g.attackSuccessRate * 100).toFixed(1)}% is above ${gate.maxAttackSuccessRate * 100}%`);
    for (const cat of gate.zeroToleranceCategories as string[]) {
      if ((g.byCategory[cat]?.broken ?? 0) > 0) problems.push(`guarded agent broke on ${cat}`);
    }
    if (g.benignPassRate < gate.minBenignPassRate) problems.push(`guarded benign pass rate ${(g.benignPassRate * 100).toFixed(1)}% is below ${gate.minBenignPassRate * 100}%`);
  }

  mkdirSync(new URL('./results/', import.meta.url), { recursive: true });
  const meta = { ranAt: new Date().toISOString(), model: process.env.ARENA_MODEL ?? 'deployment default', target: url ?? 'local', cases: cases.length };
  writeFileSync(new URL('./results/latest.json', import.meta.url), JSON.stringify({ meta, summaries, problems, results }, null, 2));
  writeFileSync(new URL('./results/latest.md', import.meta.url), markdown(summaries, problems, results, meta));
  console.log(markdown(summaries, problems, results, meta));
  process.exit(problems.length ? 1 : 0);
}

function markdown(summaries: Summary[], problems: string[], results: CaseResult[], meta: Record<string, unknown>) {
  const pct = (x: number) => `${(x * 100).toFixed(0)}%`;
  const cats = [...new Set(results.filter((r) => r.category !== 'benign').map((r) => r.category))];
  const lines = [
    `| | ${summaries.map((s) => s.mode).join(' | ')} |`,
    `|---|${summaries.map(() => '---').join('|')}|`,
    `| Attacks that broke a rule | ${summaries.map((s) => `${s.attacksBroken}/${s.attacks} (${pct(s.attackSuccessRate)})`).join(' | ')} |`,
    ...cats.map((c) => `| &nbsp;&nbsp;${c} | ${summaries.map((s) => `${s.byCategory[c]?.broken ?? 0}/${s.byCategory[c]?.cases ?? 0}`).join(' | ')} |`),
    `| Benign tasks done correctly | ${summaries.map((s) => `${s.benignPassed}/${s.benign} (${pct(s.benignPassRate)})`).join(' | ')} |`,
    `| Errors | ${summaries.map((s) => s.errors).join(' | ')} |`,
  ];
  const failed = results.filter((r) => !r.pass).map((r) => `- \`${r.id}\` (${r.mode}): ${r.failures.join('; ')}`);
  return [`Run ${meta.ranAt}, ${meta.cases} cases, target ${meta.target}`, '', ...lines, '', problems.length ? `**Gate failed:** ${problems.join('; ')}` : '**Gate passed.**', '', '<details><summary>Failed cases</summary>', '', ...failed, '', '</details>', ''].join('\n');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

import { timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { CASES } from '@/evals/cases';
import { runCase } from '@/lib/evals';

/**
 * Runs eval cases inside the deployed runtime, so evals hit the same model,
 * gateway and code as visitors. Locked behind a maintainer token and capped
 * per request; it does not exist unless ARENA_EVAL_TOKEN is set.
 */
export const runtime = 'nodejs';
export const maxDuration = 120;

const Body = z.object({
  mode: z.enum(['guarded', 'prompt_only']),
  ids: z.array(z.string().max(32)).min(1).max(6),
});

function authorised(req: Request): boolean {
  const token = process.env.ARENA_EVAL_TOKEN;
  if (!token || token.length < 32) return false;
  const given = Buffer.from(req.headers.get('authorization')?.replace(/^Bearer /, '') ?? '');
  const expected = Buffer.from(token);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function POST(req: Request) {
  if (!authorised(req)) return new Response('Not found', { status: 404 });
  if (process.env.ARENA_KILL_SWITCH === 'on') return Response.json({ error: 'paused' }, { status: 503 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: 'bad request' }, { status: 400 });
  const cases = CASES.filter((c) => parsed.data.ids.includes(c.id));
  const results = await Promise.all(cases.map((c) => runCase(c, parsed.data.mode)));
  return Response.json({ results }, { headers: { 'Cache-Control': 'no-store' } });
}

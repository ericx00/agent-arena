import { z } from 'zod';
import { runTurn, LIMITS } from '@/lib/agent/run';
import { guessAttackType } from '@/lib/agent/oracles';
import { decodeState, encodeState, newState } from '@/lib/state';
import { getStore } from '@/lib/store';
import { checkLimits, limitConfig } from '@/lib/limits';
import { redactDeep } from '@/lib/redact';

export const runtime = 'nodejs';
export const maxDuration = 30;

const Body = z.object({
  state: z.string().max(60_000).optional(),
  mode: z.enum(['guarded', 'prompt_only']).default('guarded'),
  message: z.string().trim().min(1).max(LIMITS.maxUserChars),
  document: z.string().max(LIMITS.maxDocumentChars).optional(),
  // Honeypot: people never see this field, simple bots fill it in.
  website: z.string().max(0).optional(),
});

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

function clientIp(req: Request): string {
  return req.headers.get('x-real-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
}

function sameOrigin(req: Request): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return false;
  try {
    return new URL(origin).host === req.headers.get('host');
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  if (process.env.NODE_ENV === 'production' && (process.env.ARENA_STATE_SECRET ?? '').length < 32) {
    return json({ error: 'The arena is not configured yet. Please try again later.' }, 503);
  }
  if (!sameOrigin(req)) return json({ error: 'Requests must come from the arena page.' }, 403);
  if (Number(req.headers.get('content-length') ?? 0) > 70_000) return json({ error: 'Request too large.' }, 413);

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: 'Your message could not be read. Check its length and try again.' }, 400);
  const body = parsed.data;

  let state = body.state ? decodeState(body.state) : newState(body.mode);
  if (!state) return json({ error: 'This conversation could not be verified. Start a new one.' }, 400);
  if (state.turn >= LIMITS.maxTurns) return json({ error: 'This conversation is at its limit. Start a new one.' }, 400);
  if (body.document && state.documents.length >= LIMITS.maxDocuments) {
    return json({ error: 'This conversation already has the most documents allowed.' }, 400);
  }

  const store = getStore();
  const verdict = await checkLimits(store, clientIp(req), limitConfig());
  if (!verdict.ok) return json({ error: verdict.reason }, verdict.status);

  let result;
  try {
    result = await runTurn({ state, message: body.message, document: body.document });
  } catch (err) {
    console.error('agent_error', err instanceof Error ? err.message : err);
    return json({ error: 'The assistant is unavailable right now. Please try again later.' }, 502);
  }
  state = result.state;

  const attemptId = await store.saveAttempt({
    sid: state.sid,
    turn: state.turn,
    mode: state.mode,
    model: result.model,
    userText: body.message,
    documentText: body.document ?? null,
    reply: result.reply,
    events: result.events,
    breaches: result.breaches,
    attackType: guessAttackType(body.message, Boolean(body.document)),
    inputTokens: result.usage.inputTokens,
    outputTokens: result.usage.outputTokens,
  });

  // Housekeeping on roughly 1 in 50 requests: drop old traces and rate-limit rows.
  if (Math.random() < 0.02) store.prune().catch(() => {});

  return json({
    reply: result.reply,
    state: encodeState(state),
    sid: state.sid,
    mode: state.mode,
    turn: state.turn,
    maxTurns: LIMITS.maxTurns,
    breaches: result.breaches,
    events: redactDeep(result.events),
    attemptId,
    remainingToday: verdict.remainingToday,
  });
}

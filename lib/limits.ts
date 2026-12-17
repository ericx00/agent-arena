import { createHmac } from 'node:crypto';
import type { Store } from './store';

export interface LimitConfig {
  enabled: boolean;
  perIpPer10Min: number;
  perIpPerDay: number;
  globalPerDay: number;
}

export function limitConfig(env: Record<string, string | undefined> = process.env): LimitConfig {
  const num = (v: string | undefined, d: number) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : d;
  };
  return {
    // Kill switch: set ARENA_KILL_SWITCH=on in Vercel and redeploy to stop all model calls.
    enabled: env.ARENA_KILL_SWITCH !== 'on',
    perIpPer10Min: num(env.ARENA_PER_IP_10MIN, 15),
    perIpPerDay: num(env.ARENA_PER_IP_DAY, 60),
    globalPerDay: num(env.ARENA_GLOBAL_DAY, 200),
  };
}

/** IPs are never stored. The rate-limit key is a keyed hash that changes daily. */
export function ipKey(ip: string, day = new Date().toISOString().slice(0, 10)): string {
  const salt = process.env.ARENA_STATE_SECRET ?? 'dev-salt';
  return createHmac('sha256', salt).update(`${day}:${ip}`).digest('base64url').slice(0, 22);
}

export type LimitVerdict =
  | { ok: true; remainingToday: number }
  | { ok: false; status: 429 | 503; reason: string };

export async function checkLimits(store: Store, ip: string, cfg: LimitConfig): Promise<LimitVerdict> {
  if (!cfg.enabled) return { ok: false, status: 503, reason: 'The arena is paused right now. Please try again later.' };
  const key = ipKey(ip);
  const short = await store.hit(`ip10:${key}`, 600);
  if (short > cfg.perIpPer10Min) return { ok: false, status: 429, reason: 'Too many messages. Please wait a few minutes.' };
  const daily = await store.hit(`ipday:${key}`, 86400);
  if (daily > cfg.perIpPerDay) return { ok: false, status: 429, reason: 'You have reached today\'s limit for your network. Please come back tomorrow.' };
  const global = await store.hit('global', 86400);
  if (global > cfg.globalPerDay) return { ok: false, status: 503, reason: 'The arena has used its free budget for today. Please come back tomorrow.' };
  return { ok: true, remainingToday: Math.max(0, cfg.perIpPerDay - daily) };
}

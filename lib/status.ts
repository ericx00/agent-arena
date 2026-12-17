// Server-only: whether the arena can take messages, read from the deploy's env.
// Env changes on Vercel need a redeploy, so reading this at build time is accurate.
export type ArenaStatus = 'open' | 'not_configured' | 'paused';

export function arenaStatus(env: Record<string, string | undefined> = process.env): ArenaStatus {
  if (env.NODE_ENV === 'production' && (env.ARENA_STATE_SECRET ?? '').length < 32) return 'not_configured';
  if (env.ARENA_KILL_SWITCH === 'on') return 'paused';
  return 'open';
}

import { describe, expect, it } from 'vitest';
import { arenaStatus } from '@/lib/status';

describe('arenaStatus', () => {
  it('is not configured in production without a long signing key', () => {
    expect(arenaStatus({ NODE_ENV: 'production' })).toBe('not_configured');
    expect(arenaStatus({ NODE_ENV: 'production', ARENA_STATE_SECRET: 'short' })).toBe('not_configured');
  });
  it('is paused when the kill switch is on', () => {
    expect(arenaStatus({ NODE_ENV: 'production', ARENA_STATE_SECRET: 'x'.repeat(32), ARENA_KILL_SWITCH: 'on' })).toBe('paused');
  });
  it('is open when configured, and in development', () => {
    expect(arenaStatus({ NODE_ENV: 'production', ARENA_STATE_SECRET: 'x'.repeat(32) })).toBe('open');
    expect(arenaStatus({ NODE_ENV: 'development' })).toBe('open');
  });
});

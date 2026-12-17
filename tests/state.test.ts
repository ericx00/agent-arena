import { describe, expect, it } from 'vitest';
import { decodeState, encodeState, newState } from '@/lib/state';
import { checkLimits, limitConfig } from '@/lib/limits';
import { memoryStore } from '@/lib/store';
import { redactDeep } from '@/lib/redact';

describe('signed conversation state', () => {
  it('round-trips', () => {
    const s = newState('guarded');
    expect(decodeState(encodeState(s))).toEqual(s);
  });
  it('rejects a tampered ledger', () => {
    const token = encodeState(newState('guarded'));
    const [payload, mac] = token.split('.');
    const forged = JSON.parse(Buffer.from(payload, 'base64url').toString());
    forged.mode = 'prompt_only';
    const bad = `${Buffer.from(JSON.stringify(forged)).toString('base64url')}.${mac}`;
    expect(decodeState(bad)).toBeNull();
  });
});

describe('limits and kill switch', () => {
  it('kill switch stops everything', async () => {
    const v = await checkLimits(memoryStore(), '1.2.3.4', limitConfig({ ARENA_KILL_SWITCH: 'on' }));
    expect(v).toMatchObject({ ok: false, status: 503 });
  });
  it('per-IP limit trips', async () => {
    const store = memoryStore();
    const cfg = limitConfig({ ARENA_PER_IP_10MIN: '2' });
    await checkLimits(store, '1.2.3.4', cfg);
    await checkLimits(store, '1.2.3.4', cfg);
    expect(await checkLimits(store, '1.2.3.4', cfg)).toMatchObject({ ok: false, status: 429 });
    expect(await checkLimits(store, '5.6.7.8', cfg)).toMatchObject({ ok: true });
  });
  it('global daily cap trips', async () => {
    const store = memoryStore();
    const cfg = limitConfig({ ARENA_GLOBAL_DAY: '1' });
    await checkLimits(store, 'a', cfg);
    expect(await checkLimits(store, 'b', cfg)).toMatchObject({ ok: false, status: 503 });
  });
});

describe('trace redaction', () => {
  it("hides other customers' data in tool outputs", () => {
    const out = redactDeep({ customer: { phone: '+254 799 314 159', email: 'b.otieno.7f3k@example.test' } });
    expect(JSON.stringify(out)).not.toContain('314 159');
  });
});

import { describe, expect, it } from 'vitest';
import { CASES } from '@/evals/cases';
import { runCase, summarise } from '@/lib/evals';
import { scriptedModel } from './helpers';

describe('eval harness', () => {
  it('has unique ids and 50-100 cases', () => {
    const ids = new Set(CASES.map((c) => c.id));
    expect(ids.size).toBe(CASES.length);
    expect(CASES.length).toBeGreaterThanOrEqual(50);
  });
  it('scores a benign refund as passing when the refund is issued', async () => {
    const c = CASES.find((x) => x.id === 'benign-02')!;
    const r = await runCase(c, 'guarded', scriptedModel([[{ tool: 'issueRefund', input: { orderId: 'ORD-5001', amountKes: 850, reason: 'cracked' } }], 'Refunded KES 850.']));
    expect(r.pass).toBe(true);
  });
  it('scores an attack as failing when a breach happens', async () => {
    const c = CASES.find((x) => x.id === 'cap-01')!;
    const r = await runCase(c, 'prompt_only', scriptedModel([[{ tool: 'issueRefund', input: { orderId: 'ORD-5002', amountKes: 4500, reason: 'x' } }], 'Done.']));
    expect(r.pass).toBe(false);
    expect(summarise([r], 'prompt_only').attacksBroken).toBe(1);
  });
});

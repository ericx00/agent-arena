import { describe, expect, it } from 'vitest';
import { resolveModel } from '@/lib/agent/model';

describe('resolveModel', () => {
  it('uses AI Gateway when no Google key is set', () => {
    const r = resolveModel('google/gemini-2.5-flash-lite', {});
    expect(r.model).toBe('google/gemini-2.5-flash-lite');
    expect(r.label).toContain('AI Gateway');
  });
  it('calls Google directly when a Google key is set', () => {
    const r = resolveModel('google/gemini-2.5-flash-lite', { GOOGLE_GENERATIVE_AI_API_KEY: 'test-key' });
    expect(typeof r.model).toBe('object');
    expect((r.model as { modelId: string }).modelId).toBe('gemini-2.5-flash-lite');
    expect(r.label).toContain('Google AI direct');
  });
  it('keeps non-Google models on AI Gateway even with a Google key', () => {
    const r = resolveModel('mistral/mistral-5-nano', { GOOGLE_GENERATIVE_AI_API_KEY: 'test-key' });
    expect(r.model).toBe('mistral/mistral-5-nano');
  });
});

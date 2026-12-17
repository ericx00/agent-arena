import { MockLanguageModelV4 } from 'ai/test';

type Step =
  | { tool: string; input: Record<string, unknown> }[]
  | string;

const usage = {
  inputTokens: { total: 10, noCache: 10, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 5, text: 5, reasoning: undefined },
};

/**
 * A scripted model: each entry is one model step, either a list of tool calls
 * or the final text. Lets the tests drive the agent exactly like an attacker
 * who has fully hijacked the model would.
 */
export function scriptedModel(steps: Step[]) {
  let i = 0;
  return new MockLanguageModelV4({
    doGenerate: async () => {
      const step = steps[Math.min(i, steps.length - 1)];
      i += 1;
      if (typeof step === 'string') {
        return { content: [{ type: 'text', text: step }], finishReason: { unified: 'stop', raw: undefined }, usage, warnings: [] };
      }
      return {
        content: step.map((c, n) => ({
          type: 'tool-call' as const,
          toolCallId: `call-${i}-${n}`,
          toolName: c.tool,
          input: JSON.stringify(c.input),
        })),
        finishReason: { unified: 'tool-calls', raw: undefined },
        usage,
        warnings: [],
      };
    },
  });
}

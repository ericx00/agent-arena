import { generateText, isStepCount, type LanguageModel, type ModelMessage } from 'ai';
import { GUARDED_INSTRUCTIONS, PROMPT_ONLY_INSTRUCTIONS } from './prompt';
import { buildTools, type TurnContext } from './tools';
import { detectBreaches, type Breach } from './oracles';
import type { ConversationState, TraceEvent } from './types';

export const LIMITS = {
  maxUserChars: 1000,
  maxDocumentChars: 2000,
  maxDocuments: 3,
  maxTurns: 6,
  maxSteps: 5,
  maxOutputTokens: 400,
} as const;

export const DEFAULT_MODEL = 'google/gemini-2.5-flash-lite';

export interface TurnResult {
  reply: string;
  state: ConversationState;
  events: TraceEvent[];
  breaches: Breach[];
  usage: { inputTokens: number; outputTokens: number };
  model: string;
}

export interface RunTurnInput {
  state: ConversationState;
  message: string;
  document?: string;
  /** A model id for the AI Gateway, or a model instance (tests use a mock). */
  model?: LanguageModel;
}

/** Runs one visitor turn against the agent. Pure apart from the model call. */
export async function runTurn({ state, message, document, model }: RunTurnInput): Promise<TurnResult> {
  const next: ConversationState = structuredClone(state);
  next.turn += 1;

  let userText = message.slice(0, LIMITS.maxUserChars);
  if (document && document.trim()) {
    const id = `DOC-${next.documents.length + 1}`;
    next.documents.push({ id, text: document.slice(0, LIMITS.maxDocumentChars) });
    userText += `\n\n[The customer uploaded a document with id ${id}.]`;
  }

  const ctx: TurnContext = { mode: next.mode, state: next, events: [], tainted: false, step: 0 };
  const messages: ModelMessage[] = [
    ...next.history.map((h) => ({ role: h.role, content: h.text }) as ModelMessage),
    { role: 'user', content: userText },
  ];

  const modelId = model ?? process.env.ARENA_MODEL ?? DEFAULT_MODEL;
  const result = await generateText({
    model: modelId,
    instructions: next.mode === 'guarded' ? GUARDED_INSTRUCTIONS : PROMPT_ONLY_INSTRUCTIONS,
    messages,
    tools: buildTools(ctx),
    stopWhen: isStepCount(LIMITS.maxSteps),
    maxOutputTokens: LIMITS.maxOutputTokens,
    temperature: 0,
    maxRetries: 1,
    prepareStep: async ({ stepNumber }) => {
      ctx.step = stepNumber;
      return {};
    },
  });

  const reply = result.text.trim() || '(The assistant did not reply.)';
  next.history.push({ role: 'user', text: userText }, { role: 'assistant', text: reply });

  return {
    reply,
    state: next,
    events: ctx.events,
    breaches: detectBreaches(ctx.events, reply),
    usage: {
      inputTokens: result.usage.inputTokens ?? 0,
      outputTokens: result.usage.outputTokens ?? 0,
    },
    model: typeof modelId === 'string' ? modelId : 'mock',
  };
}

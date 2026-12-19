import { createGoogleGenerativeAI } from '@ai-sdk/google';
import type { LanguageModel } from 'ai';

/**
 * Picks where model calls go.
 * - With GOOGLE_GENERATIVE_AI_API_KEY set, Google models are called directly with that key.
 *   A key from Google AI Studio has a free tier that needs no card.
 * - Otherwise the plain model id goes to Vercel AI Gateway (OIDC on Vercel). On a Hobby team
 *   that needs a card on file, and free credit only covers a few models, so most models need
 *   bought credit.
 */
export function resolveModel(modelId: string, env: Record<string, string | undefined> = process.env): {
  model: LanguageModel;
  label: string;
} {
  const key = env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (key && modelId.startsWith('google/')) {
    const name = modelId.slice('google/'.length);
    return { model: createGoogleGenerativeAI({ apiKey: key })(name), label: `${modelId} (Google AI direct)` };
  }
  return { model: modelId, label: `${modelId} (AI Gateway)` };
}

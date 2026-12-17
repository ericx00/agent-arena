import { createHmac, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import type { ConversationState, Mode } from './agent/types';

/**
 * Conversation state travels to the browser and back as a signed token, so the
 * server keeps no session store and never trusts a history the client wrote.
 */
const devSecret = randomBytes(32).toString('hex');

function secret(): string {
  const s = process.env.ARENA_STATE_SECRET;
  if (s && s.length >= 32) return s;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('ARENA_STATE_SECRET must be set (32+ characters) in production');
  }
  return devSecret;
}

function sign(payload: string): string {
  return createHmac('sha256', secret()).update(payload).digest('base64url');
}

export function newState(mode: Mode): ConversationState {
  return { v: 1, sid: randomUUID(), mode, turn: 0, history: [], refunds: [], pendingApprovals: [], documents: [] };
}

export function encodeState(state: ConversationState): string {
  const payload = Buffer.from(JSON.stringify(state)).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

export function decodeState(token: string): ConversationState | null {
  const [payload, mac] = token.split('.');
  if (!payload || !mac) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(mac);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const state = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as ConversationState;
    return state.v === 1 ? state : null;
  } catch {
    return null;
  }
}

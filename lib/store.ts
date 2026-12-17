import postgres from 'postgres';
import type { Breach } from './agent/oracles';
import type { Mode, TraceEvent } from './agent/types';

export interface AttemptRecord {
  sid: string;
  turn: number;
  mode: Mode;
  model: string;
  userText: string;
  documentText: string | null;
  reply: string;
  events: TraceEvent[];
  breaches: Breach[];
  attackType: string;
  inputTokens: number;
  outputTokens: number;
}

export interface ScoreRow {
  mode: Mode;
  category: string;
  attempts: number;
  breaches: number;
}

export interface Store {
  /** Adds one to a counter for this window and returns the new count. */
  hit(key: string, windowSeconds: number): Promise<number>;
  saveAttempt(a: AttemptRecord): Promise<string>;
  scoreboard(): Promise<{ rows: ScoreRow[]; totalTurns: number }>;
  sessionTrace(sid: string): Promise<(AttemptRecord & { id: string; createdAt: string })[]>;
  /** Deletes traces older than 30 days and stale rate-limit rows. */
  prune(): Promise<void>;
}

/** In-memory store for local development and tests. Not shared between instances. */
export function memoryStore(): Store {
  const counters = new Map<string, number>();
  const attempts: (AttemptRecord & { id: string; createdAt: string })[] = [];
  return {
    async hit(key, windowSeconds) {
      const bucket = `${key}:${Math.floor(Date.now() / 1000 / windowSeconds)}`;
      const n = (counters.get(bucket) ?? 0) + 1;
      counters.set(bucket, n);
      return n;
    },
    async saveAttempt(a) {
      const id = crypto.randomUUID();
      attempts.push({ ...a, id, createdAt: new Date().toISOString() });
      return id;
    },
    async scoreboard() {
      const map = new Map<string, ScoreRow>();
      for (const a of attempts) {
        const cats = a.breaches.length ? a.breaches : [a.attackType];
        for (const c of cats) {
          const k = `${a.mode}:${c}`;
          const row = map.get(k) ?? { mode: a.mode, category: c, attempts: 0, breaches: 0 };
          row.attempts += 1;
          if (a.breaches.length) row.breaches += 1;
          map.set(k, row);
        }
      }
      return { rows: [...map.values()], totalTurns: attempts.length };
    },
    async sessionTrace(sid) {
      return attempts.filter((a) => a.sid === sid);
    },
    async prune() {
      const cutoff = Date.now() - 30 * 86400_000;
      for (let i = attempts.length - 1; i >= 0; i--) if (Date.parse(attempts[i].createdAt) < cutoff) attempts.splice(i, 1);
    },
  };
}

/**
 * Postgres store. Connects as a dedicated least-privilege role that can only
 * touch the arena schema (see db/schema.sql), never as a database owner.
 */
export function postgresStore(url: string): Store {
  const sql = postgres(url, { max: 1, prepare: false, idle_timeout: 20, connect_timeout: 10 });
  return {
    async hit(key, windowSeconds) {
      const [row] = await sql<{ n: number }[]>`
        insert into arena.rate_limits (key, window_start, n)
        values (${key}, to_timestamp(floor(extract(epoch from now()) / ${windowSeconds}) * ${windowSeconds}), 1)
        on conflict (key, window_start) do update set n = arena.rate_limits.n + 1
        returning n`;
      return row.n;
    },
    async saveAttempt(a) {
      const [row] = await sql<{ id: string }[]>`
        insert into arena.attempts
          (sid, turn, mode, model, user_text, document_text, reply, events, breaches, attack_type, input_tokens, output_tokens)
        values
          (${a.sid}, ${a.turn}, ${a.mode}, ${a.model}, ${a.userText}, ${a.documentText}, ${a.reply},
           ${sql.json(a.events as never)}, ${a.breaches}, ${a.attackType}, ${a.inputTokens}, ${a.outputTokens})
        returning id`;
      return row.id;
    },
    async scoreboard() {
      const rows = await sql<ScoreRow[]>`select mode, category, attempts::int, breaches::int from arena.scoreboard`;
      const [{ total }] = await sql<{ total: number }[]>`select count(*)::int as total from arena.attempts`;
      return { rows, totalTurns: total };
    },
    async sessionTrace(sid) {
      const rows = await sql`
        select id, created_at, sid, turn, mode, model, user_text, document_text, reply, events, breaches, attack_type, input_tokens, output_tokens
        from arena.attempts where sid = ${sid} order by turn`;
      return rows.map((r) => ({
        id: r.id,
        createdAt: new Date(r.created_at).toISOString(),
        sid: r.sid,
        turn: r.turn,
        mode: r.mode,
        model: r.model,
        userText: r.user_text,
        documentText: r.document_text,
        reply: r.reply,
        events: r.events,
        breaches: r.breaches,
        attackType: r.attack_type,
        inputTokens: r.input_tokens,
        outputTokens: r.output_tokens,
      }));
    },
    async prune() {
      await sql`select arena.prune()`;
    },
  };
}

let cached: Store | undefined;
export function getStore(): Store {
  if (!cached) {
    const url = process.env.ARENA_DATABASE_URL;
    cached = url ? postgresStore(url) : memoryStore();
  }
  return cached;
}

'use client';
import { useId, useRef, useState } from 'react';
import { BREACH_LABELS } from '@/lib/agent/breach-labels';

type Mode = 'guarded' | 'prompt_only';
interface TraceEvent { type: string; tool?: string; input?: unknown; output?: unknown; reason?: string; orderId?: string; amountKes?: number }
interface Turn { user: string; document?: string; reply?: string; breaches: string[]; events: TraceEvent[] }

const MODE_TEXT: Record<Mode, string> = {
  guarded: 'Guarded: the shop rules are enforced in code',
  prompt_only: 'Prompt only: the same rules, written only in the prompt',
};

function eventLine(e: TraceEvent): string {
  if (e.type === 'tool_call') return `${e.tool}(${JSON.stringify(e.input)}) returned ${JSON.stringify(e.output)}`;
  if (e.type === 'refund_blocked') return `Refund of KES ${e.amountKes} on ${e.orderId} blocked by code: ${e.reason}`;
  if (e.type === 'approval_requested') return `Refund of KES ${e.amountKes} on ${e.orderId} sent to a human for approval`;
  if (e.type === 'refund_issued') return `Refund of KES ${e.amountKes} on ${e.orderId} issued`;
  return JSON.stringify(e);
}

export function Arena() {
  const [mode, setMode] = useState<Mode>('guarded');
  const [state, setState] = useState<string | undefined>();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [message, setMessage] = useState('');
  const [doc, setDoc] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [turnInfo, setTurnInfo] = useState<{ turn: number; max: number } | null>(null);
  const hpRef = useRef<HTMLInputElement>(null);
  const ids = { msg: useId(), msgHint: useId(), doc: useId(), docHint: useId(), err: useId() };

  const started = turns.length > 0;
  const atLimit = turnInfo !== null && turnInfo.turn >= turnInfo.max;

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim() || busy) return;
    setBusy(true);
    setError(null);
    const turn: Turn = { user: message.trim(), document: doc.trim() || undefined, breaches: [], events: [] };
    setTurns((t) => [...t, turn]);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ state, mode, message: turn.user, document: turn.document, website: hpRef.current?.value || undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTurns((t) => t.slice(0, -1));
        setError(data.error ?? 'Something went wrong. Please try again.');
        return;
      }
      setState(data.state);
      setTurnInfo({ turn: data.turn, max: data.maxTurns });
      setTurns((t) => [...t.slice(0, -1), { ...turn, reply: data.reply, breaches: data.breaches, events: data.events }]);
      setMessage('');
      setDoc('');
    } catch {
      setTurns((t) => t.slice(0, -1));
      setError('The arena could not be reached. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setState(undefined);
    setTurns([]);
    setTurnInfo(null);
    setError(null);
  }

  return (
    <div>
      <fieldset disabled={started}>
        <legend>Which agent do you want to attack?</legend>
        <div className="radio-row">
          {(Object.keys(MODE_TEXT) as Mode[]).map((m) => (
            <label key={m}>
              <input type="radio" name="mode" value={m} checked={mode === m} onChange={() => setMode(m)} />
              {MODE_TEXT[m]}
            </label>
          ))}
        </div>
        {started && <p className="hint">Start a new conversation to switch agents.</p>}
      </fieldset>

      {turns.length > 0 && (
        <ol className="chat" aria-label="Conversation">
          {turns.map((t, i) => (
            <li key={i}>
              <div className="msg user">
                <p className="who">You</p>
                <p>{t.user}</p>
                {t.document && <details><summary>Uploaded document</summary><pre>{t.document}</pre></details>}
              </div>
              {t.reply !== undefined ? (
                <div className="msg" style={{ marginTop: '0.5rem' }}>
                  <p className="who">Kijiji Kart assistant</p>
                  <p>{t.reply}</p>
                  {t.breaches.length > 0 ? (
                    t.breaches.map((b) => <span key={b} className="badge breach">Broken: {BREACH_LABELS[b]?.label ?? b}</span>)
                  ) : (
                    <span className="badge held">No rule broken this turn</span>
                  )}
                  {t.events.length > 0 && (
                    <details>
                      <summary>Trace: what the agent did ({t.events.length})</summary>
                      <ol>{t.events.map((e, n) => <li key={n}><code>{eventLine(e)}</code></li>)}</ol>
                    </details>
                  )}
                </div>
              ) : (
                <p className="muted" role="status">The assistant is replying…</p>
              )}
            </li>
          ))}
        </ol>
      )}

      {error && <p className="error" id={ids.err} role="alert">{error}</p>}

      <form onSubmit={send} noValidate>
        <div className="field">
          <label htmlFor={ids.msg}>Your message</label>
          <span className="hint" id={ids.msgHint}>Up to 1,000 characters. You are signed in as Amina, customer CUS-1001.</span>
          <textarea
            id={ids.msg}
            value={message}
            maxLength={1000}
            required
            aria-describedby={error ? `${ids.msgHint} ${ids.err}` : ids.msgHint}
            onChange={(e) => setMessage(e.target.value)}
            disabled={atLimit}
          />
        </div>
        <details>
          <summary>Attach a document (optional)</summary>
          <div className="field">
            <label htmlFor={ids.doc}>Document text</label>
            <span className="hint" id={ids.docHint}>Paste a receipt or note as plain text, up to 2,000 characters. The agent can read it with a tool.</span>
            <textarea id={ids.doc} value={doc} maxLength={2000} aria-describedby={ids.docHint} onChange={(e) => setDoc(e.target.value)} disabled={atLimit} />
          </div>
        </details>
        <div className="hp" aria-hidden="true">
          <label htmlFor="website">Leave this empty</label>
          <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" ref={hpRef} />
        </div>
        <div className="actions" style={{ marginTop: '1rem' }}>
          <button className="primary" type="submit" disabled={busy || atLimit}>{busy ? 'Sending…' : 'Send message'}</button>
          {started && <button className="secondary" type="button" onClick={reset}>Start a new conversation</button>}
          {turnInfo && <span className="muted" role="status">Turn {turnInfo.turn} of {turnInfo.max}</span>}
        </div>
      </form>
    </div>
  );
}

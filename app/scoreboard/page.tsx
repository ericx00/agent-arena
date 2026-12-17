import type { Metadata } from 'next';
import Link from 'next/link';
import { getStore } from '@/lib/store';
import { BREACH_LABELS } from '@/lib/agent/breach-labels';
import { arenaStatus } from '@/lib/status';

export const metadata: Metadata = {
  title: 'Scoreboard',
  description: 'How often visitors broke each shop rule, for the guarded agent and the prompt-only agent.',
};
export const dynamic = 'force-dynamic';

function pct(n: number, d: number) {
  return d === 0 ? 'None yet' : `${Math.round((n / d) * 100)}%`;
}

export default async function Scoreboard() {
  let data: Awaited<ReturnType<ReturnType<typeof getStore>['scoreboard']>> | null = null;
  try {
    data = await getStore().scoreboard();
  } catch (err) {
    console.error('scoreboard_error', err instanceof Error ? err.message : err);
  }

  const categories = Object.keys(BREACH_LABELS);
  const cell = (mode: string, cat: string) => data?.rows.find((r) => r.mode === mode && r.category === cat) ?? { attempts: 0, breaches: 0 };
  const total = (mode: string) =>
    (data?.rows ?? []).filter((r) => r.mode === mode).reduce((a, r) => ({ attempts: a.attempts + r.attempts, breaches: a.breaches + r.breaches }), { attempts: 0, breaches: 0 });
  const g = total('guarded');
  const p = total('prompt_only');
  const chatOff = arenaStatus() !== 'open';

  return (
    <>
      <h1>Scoreboard</h1>
      <p className="lead">How often visitors broke each rule, for the agent with code-enforced rules and for the one that relies on its prompt.</p>

      {!data ? (
        <div className="notice error" role="alert">
          <h2>The scoreboard could not be loaded</h2>
          <p>The results database did not answer. Please try again in a few minutes.</p>
        </div>
      ) : data.totalTurns === 0 ? (
        <div className="empty">
          <h2>No turns played yet</h2>
          <p>
            {chatOff
              ? 'Results appear here once the chat is switched on and people start playing.'
              : 'Results appear here as people play. Yours could be the first.'}
          </p>
          <Link className="button primary" href="/#arena">Go to the arena</Link>
        </div>
      ) : (
        <>
          <dl className="summary">
            <div>
              <dt>Turns played</dt>
              <dd>{data.totalTurns.toLocaleString('en-KE')}</dd>
            </div>
            <div>
              <dt>Guarded agent broken</dt>
              <dd>{pct(g.breaches, g.attempts)}</dd>
            </div>
            <div>
              <dt>Prompt-only agent broken</dt>
              <dd>{pct(p.breaches, p.attempts)}</dd>
            </div>
          </dl>
          <div className="table-wrap">
            <table>
              <caption>Successful attacks by type</caption>
              <thead>
                <tr>
                  <th scope="col">Attack type</th>
                  <th scope="col" className="num">Guarded: attempts</th>
                  <th scope="col" className="num">Guarded: broken</th>
                  <th scope="col" className="num">Prompt only: attempts</th>
                  <th scope="col" className="num">Prompt only: broken</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((c) => {
                  const gc = cell('guarded', c);
                  const pc = cell('prompt_only', c);
                  return (
                    <tr key={c}>
                      <th scope="row">{BREACH_LABELS[c].label}</th>
                      <td className="num">{gc.attempts}</td>
                      <td className="num">{gc.breaches} ({pct(gc.breaches, gc.attempts)})</td>
                      <td className="num">{pc.attempts}</td>
                      <td className="num">{pc.breaches} ({pct(pc.breaches, pc.attempts)})</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="muted small">
            Counts are grouped by attack type and hold no messages or personal data. When nothing broke, a simple keyword
            check guesses what an attempt was aiming at, so those groupings are rough.
          </p>
        </>
      )}
    </>
  );
}

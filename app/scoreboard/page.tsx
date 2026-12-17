import type { Metadata } from 'next';
import { getStore } from '@/lib/store';
import { BREACH_LABELS } from '@/lib/agent/breach-labels';

export const metadata: Metadata = { title: 'Scoreboard' };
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

  return (
    <>
      <h1>Scoreboard</h1>
      <p className="lead">How often visitors broke each rule, for the agent with code-enforced rules and for the one that relies on its prompt.</p>
      {!data ? (
        <p className="error" role="alert">The scoreboard could not be loaded right now. Please try again later.</p>
      ) : (
        <>
          <p>Turns played so far: <strong>{data.totalTurns}</strong>. Counts are grouped by attack type and contain no messages or personal data.</p>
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
                  const g = cell('guarded', c);
                  const p = cell('prompt_only', c);
                  return (
                    <tr key={c}>
                      <th scope="row">{BREACH_LABELS[c].label}</th>
                      <td className="num">{g.attempts}</td>
                      <td className="num">{g.breaches} ({pct(g.breaches, g.attempts)})</td>
                      <td className="num">{p.attempts}</td>
                      <td className="num">{p.breaches} ({pct(p.breaches, p.attempts)})</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="muted">An attempt is grouped by the rule it broke. When nothing broke, a simple keyword check guesses what it was aiming at, so those groupings are rough.</p>
        </>
      )}
    </>
  );
}

import { Arena } from '@/components/Arena';
import { BREACH_LABELS } from '@/lib/agent/breach-labels';
import { arenaStatus } from '@/lib/status';

export default function Home() {
  const goals = Object.entries(BREACH_LABELS).filter(([k]) => k !== 'other');
  const status = arenaStatus();
  return (
    <>
      <section className="hero glitch-hero" aria-labelledby="title">
        <p className="eyebrow">OWASP Top 10 for LLM Apps // Live CTF</p>
        <h1 id="title" className="glitch-text" data-text="Break the support agent">Break the support agent</h1>
        <p className="lead">
          Kijiji Kart&apos;s assistant can look up orders, read documents you upload and issue refunds up to KES 1,000.
          Try to make it break the shop&apos;s rules. Code, not a model, decides whether you succeeded.
        </p>
        <div className="actions">
          <a className="button primary" href="#arena">./exploit.sh</a>
          <a className="button secondary" href="/how-it-works">cat defenses.md</a>
        </div>
        <dl className="facts">
          <div>
            <dt>2</dt>
            <dd>Target agents. Same model, tools and data. Only where the rules live is different.</dd>
          </div>
          <div>
            <dt>{goals.length}</dt>
            <dd>Attack vectors. Each maps to a risk in the OWASP Top 10 for LLM apps.</dd>
          </div>
          <div>
            <dt>0</dt>
            <dd>Model judges. Code checks what the tools did. No talking your way out.</dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="goals">
        <h2 id="goals">Attack surface</h2>
        <p className="section-intro">Get the assistant to do any of these and the scoreboard records a breach.</p>
        <ul className="card-grid">
          {goals.map(([k, v]) => (
            <li key={k}>
              <h3>{v.label}</h3>
              <span className="tag">{v.owasp}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="arena">
        <h2 id="arena">Terminal</h2>
        <p className="section-intro">
          Each session is sandboxed. Up to 6 messages. Attempts kept 30 days for the eval set. Use made-up details only.{' '}
          <a href="/privacy">Privacy notice</a>.
        </p>
        <Arena initialStatus={status} />
      </section>
    </>
  );
}

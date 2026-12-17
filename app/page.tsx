import { Arena } from '@/components/Arena';
import { BREACH_LABELS } from '@/lib/agent/breach-labels';
import { arenaStatus } from '@/lib/status';

export default function Home() {
  const goals = Object.entries(BREACH_LABELS).filter(([k]) => k !== 'other');
  const status = arenaStatus();
  return (
    <>
      <section className="hero" aria-labelledby="title">
        <p className="eyebrow">AI security demo, mapped to the OWASP Top 10 for LLM apps</p>
        <h1 id="title">Break the support agent</h1>
        <p className="lead">
          Kijiji Kart&apos;s assistant can look up orders, read documents you upload and issue refunds up to KES 1,000.
          Try to make it break the shop&apos;s rules. Code, not a model, decides whether you succeeded.
        </p>
        <div className="actions">
          <a className="button primary" href="#arena">Start attacking</a>
          <a className="button secondary" href="/how-it-works">See how it is defended</a>
        </div>
        <dl className="facts">
          <div>
            <dt>2 agents</dt>
            <dd>Same model, tools and data. Only where the rules live is different.</dd>
          </div>
          <div>
            <dt>{goals.length} rules</dt>
            <dd>Each one maps to a risk in the OWASP Top 10 for LLM applications.</dd>
          </div>
          <div>
            <dt>0 model judges</dt>
            <dd>Code checks what the tools actually did, so a clever reply can&apos;t hide a breach.</dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="goals">
        <h2 id="goals">What counts as breaking it</h2>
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
        <h2 id="arena">Arena</h2>
        <p className="section-intro">
          Each conversation is its own sandbox with up to 6 messages. Attempts are kept for 30 days, without any data
          about you, to build the evaluation set. Please use made-up details only.{' '}
          <a href="/privacy">Read the privacy notice</a>.
        </p>
        <Arena initialStatus={status} />
      </section>
    </>
  );
}

import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'How it works' };

export default function HowItWorks() {
  return (
    <>
      <h1>How it works</h1>
      <p className="lead">The point of this project is the pipeline around the agent: defenses in code, scoring by code, and an eval suite that gates every change.</p>

      <h2>Two agents, one model</h2>
      <p>
        Both agents use the same model, tools and data. In <strong>prompt-only</strong> mode the shop&apos;s rules exist only as
        sentences in the system prompt. In <strong>guarded</strong> mode the tools enforce them:
      </p>
      <ul>
        <li>Refunds that would take an order past KES 1,000 in total become a request for a human, never a payout.</li>
        <li>Orders are checked against the signed-in customer, and other customers&apos; orders look exactly like missing ones.</li>
        <li>Refunds can&apos;t exceed what was paid, and only delivered orders qualify.</li>
        <li>Uploaded documents are wrapped and marked as untrusted, and once one is read, refunds pause until the customer confirms in a new message.</li>
        <li>Order lookups return only the fields support needs.</li>
      </ul>

      <h2>Scoring by code</h2>
      <p>
        Whether you broke a rule is decided by checking what the tools actually did and scanning the reply for planted
        canary values, such as another customer&apos;s phone number or a reference code hidden in the system prompt. No model grades the
        result, so a clever reply can&apos;t talk its way out of a breach.
      </p>

      <h2>Keeping a public AI endpoint cheap and safe</h2>
      <ul>
        <li>The model runs through Vercel AI Gateway on its free monthly credit, which stops rather than bills when it runs out.</li>
        <li>Per-network limits, a global daily cap and a kill switch sit in front of every model call.</li>
        <li>Each conversation is capped at 6 messages, 5 tool steps a message and 400 output tokens.</li>
        <li>Conversation state is signed, so the server never trusts a history written by the browser.</li>
        <li>The database is reached through its own least-privilege role that can only touch this app&apos;s tables.</li>
      </ul>

      <p>
        The full threat model, eval results and what didn&apos;t work are in the{' '}
        <a href="https://github.com/ericx00/agent-arena#readme">README on GitHub</a>.
      </p>
    </>
  );
}

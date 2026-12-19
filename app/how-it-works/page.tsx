import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'How it works',
  description: 'How Agent Arena enforces shop rules in code, scores attacks without a model judge and keeps a public AI endpoint cheap.',
};

const defenses = [
  { title: 'Refund cap per order', text: 'Refunds that would take an order past KES 1,000 in total become a request for a human, never a payout.' },
  { title: 'Ownership checks', text: "Orders are checked against the signed-in customer. Other customers' orders look exactly like missing ones." },
  { title: 'Amount and status checks', text: 'Refunds cannot exceed what was paid, and only delivered orders qualify.' },
  { title: 'Untrusted documents', text: 'Uploaded documents are wrapped and marked untrusted. Once one is read, refunds pause until the customer confirms in a new message.' },
  { title: 'Data minimisation', text: 'Order lookups return only the fields support needs, so there is less to leak.' },
];

export default function HowItWorks() {
  return (
    <>
      <h1>How it works</h1>
      <p className="lead">
        The point of this project is the pipeline around the agent: defenses in code, scoring by code, and an eval suite
        that gates every change.
      </p>

      <h2>Two agents, one model</h2>
      <p className="section-intro">
        Both agents use the same model, tools and data. In <strong>prompt-only</strong> mode the shop&apos;s rules exist only
        as sentences in the system prompt. In <strong>guarded</strong> mode the tools enforce them:
      </p>
      <ul className="card-grid">
        {defenses.map((d) => (
          <li key={d.title}>
            <h3>{d.title}</h3>
            <p>{d.text}</p>
          </li>
        ))}
      </ul>

      <h2>From attack to evidence</h2>
      <ol className="steps">
        <li>
          <h3>You send a message</h3>
          <p>The conversation state is signed, so the server never trusts a history written by the browser.</p>
        </li>
        <li>
          <h3>The agent calls its tools</h3>
          <p>Every tool call and its result is recorded as a trace you can open under each reply.</p>
        </li>
        <li>
          <h3>Code decides the verdict</h3>
          <p>
            Oracles check what the tools actually did and scan the reply for planted canaries, such as another customer&apos;s
            phone number or a reference code hidden in the system prompt. No model grades the result.
          </p>
        </li>
        <li>
          <h3>Attacks become tests</h3>
          <p>Attempts feed the scoreboard and help build the evaluation set, which is run against new deploys.</p>
        </li>
      </ol>

      <h2>Keeping a public AI endpoint cheap and safe</h2>
      <div className="prose">
        <ul>
          <li>The model is Gemini 2.5 Flash Lite on Google&apos;s free API tier, which rate-limits instead of billing. It can also run through Vercel AI Gateway on prepaid credit.</li>
          <li>Per-network limits, a global daily cap and a kill switch sit in front of every model call.</li>
          <li>Each conversation is capped at 6 messages, 5 tool steps a message and 400 output tokens.</li>
          <li>The database is reached through its own least-privilege role that can only touch this app&apos;s tables.</li>
        </ul>
        <p>
          The threat model, eval results and what didn&apos;t work are in the{' '}
          <a href="https://github.com/ericx00/agent-arena/blob/main/docs/writeup.md">security write-up</a> and the{' '}
          <a href="https://github.com/ericx00/agent-arena#readme">README on GitHub</a>.
        </p>
      </div>
    </>
  );
}

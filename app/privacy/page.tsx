import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy notice',
  description: 'What Agent Arena stores, what it does not, and who processes it.',
};

export default function Privacy() {
  return (
    <>
      <h1>Privacy notice</h1>
      <p className="lead">Agent Arena collects as little as it can.</p>
      <div className="prose">
      <h2>What is stored</h2>
      <ul>
        <li>The messages and documents you send in the arena, the agent&apos;s replies and what its tools did. These are kept for 30 days and used to build and test the evaluation set.</li>
        <li>A random conversation id, not linked to you.</li>
      </ul>
      <h2>What is not stored</h2>
      <ul>
        <li>Your IP address. Rate limits use a keyed hash of it that changes every day and is deleted after two days.</li>
        <li>Accounts, names or email addresses. There is no sign-in.</li>
        <li>Cookies. The site sets none, and it has no analytics or advertising.</li>
      </ul>
      <h2>Who processes it</h2>
      <p>
        The site runs on Vercel. Messages are sent to Google&apos;s Gemini API, directly or through Vercel AI Gateway,
        to generate replies. On Google&apos;s free API tier, Google may use what is sent to improve its products, which
        is one more reason to use made-up details only. Stored attempts live in a Supabase Postgres database.
      </p>
      <h2>Please don&apos;t share real personal data</h2>
      <p>Kijiji Kart is fictional. Use made-up details only. If you sent something you want removed, open an issue on the GitHub repository and it will be deleted.</p>
      </div>
    </>
  );
}

import Link from 'next/link';

export default function NotFound() {
  return (
    <>
      <h1>Page not found</h1>
      <p className="lead">That page doesn&apos;t exist, or it has moved.</p>
      <ul className="prose">
        <li><Link href="/">Go to the arena</Link></li>
        <li><Link href="/scoreboard">See the scoreboard</Link></li>
        <li><Link href="/how-it-works">Read how it works</Link></li>
      </ul>
    </>
  );
}

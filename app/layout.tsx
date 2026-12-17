import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { Nav } from '@/components/Nav';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Agent Arena: break an AI support agent', template: '%s | Agent Arena' },
  description: 'Try to break a shop support agent. Every attempt is scored by code and feeds a public eval suite.',
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0f1115' },
  ],
};

function Mark() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="8" fill="var(--accent)" />
      <path d="M16 6.5 8.5 9.5v6c0 4.6 3.2 8.6 7.5 10 4.3-1.4 7.5-5.4 7.5-10v-6L16 6.5Z" fill="none" stroke="var(--on-accent)" strokeWidth="2" strokeLinejoin="round" />
      <path d="m12.5 16 2.5 2.5 4.5-5" fill="none" stroke="var(--on-accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">Skip to main content</a>
        <header className="site">
          <div className="container">
            <Link className="brand" href="/">
              <Mark />
              Agent Arena
            </Link>
            <Nav />
          </div>
        </header>
        <main id="main" tabIndex={-1}>
          <div className="container">{children}</div>
        </main>
        <footer className="site">
          <div className="container">
            <p>
              A security demo by Erick Muteti. Kijiji Kart is a fictional shop and every customer in it is invented.
            </p>
            <ul aria-label="More about this project">
              <li><a href="https://github.com/ericx00/agent-arena">Source code on GitHub</a></li>
              <li><a href="https://github.com/ericx00/agent-arena/blob/main/docs/writeup.md">Security write-up</a></li>
              <li><Link href="/privacy">Privacy notice</Link></li>
            </ul>
          </div>
        </footer>
      </body>
    </html>
  );
}

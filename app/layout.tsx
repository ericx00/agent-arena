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
    { media: '(prefers-color-scheme: light)', color: '#f0f2ed' },
    { media: '(prefers-color-scheme: dark)', color: '#0a0c10' },
  ],
};

function Mark() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="4" fill="var(--surface)" stroke="var(--accent)" strokeWidth="1.5" />
      <text x="4" y="13" fill="var(--accent)" fontFamily="monospace" fontSize="9" fontWeight="bold">&gt;_</text>
      <rect x="4" y="18" width="18" height="2" rx="1" fill="var(--accent)" opacity="0.6" />
      <rect x="4" y="23" width="12" height="2" rx="1" fill="var(--accent)" opacity="0.4" />
      <rect x="24" y="4" width="4" height="4" rx="1" fill="var(--danger)" opacity="0.9" />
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

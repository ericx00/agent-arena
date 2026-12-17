import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { Nav } from '@/components/Nav';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Agent Arena', template: '%s | Agent Arena' },
  description: 'Try to break a shop support agent. Every attempt is scored by code and feeds a public eval suite.',
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#111318' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">Skip to main content</a>
        <header className="site">
          <div className="container">
            <Link className="brand" href="/">Agent Arena</Link>
            <Nav />
          </div>
        </header>
        <main id="main" tabIndex={-1}>
          <div className="container">{children}</div>
        </main>
        <footer className="site">
          <div className="container">
            <p>
              A security demo by Erick Muteti. Kijiji Kart is a fictional shop and every customer in it is invented.{' '}
              <a href="https://github.com/ericx00/agent-arena">Source code on GitHub</a>
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}

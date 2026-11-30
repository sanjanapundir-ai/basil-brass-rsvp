import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { SESSION_COOKIE } from '@/lib/auth';
import './globals.css';

export const metadata: Metadata = {
  title: 'Basil & Brass: RSVP headcount',
  description: 'Upload a guest list, collect RSVPs by email, and get a reliable headcount for the caterer.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="site">
          <a href="/" className="brand">Basil &amp; Brass</a>
          <span className="tag">RSVP &amp; headcount</span>
          {cookies().has(SESSION_COOKIE) && (
            <nav aria-label="Main">
              <a href="/">Events</a>
              <a href="/ops">Operations</a>
            </nav>
          )}
          {cookies().has(SESSION_COOKIE) && (
            <form method="post" action="/api/auth/logout" className="signout">
              <button type="submit">Sign out</button>
            </form>
          )}
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}

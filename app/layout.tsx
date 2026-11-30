import type { Metadata } from 'next';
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
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}

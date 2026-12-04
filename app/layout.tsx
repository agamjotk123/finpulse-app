/**
 * Root layout: the outer frame that wraps EVERY page of the site (home, About, Feedback, Log in, History...).
 * It sets the fonts, the browser-tab title and description, and loads anonymous analytics.
 */
import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css'; // global styles (background, card style, gradient text)
import { SITE } from '@/lib/site';
import { AnalyticsProvider } from '@/components/AnalyticsProvider';

// Two fonts: Inter for normal text, JetBrains Mono for numbers/code. Exposed as CSS variables for Tailwind.
const sans = Inter({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono', display: 'swap' });

// Title and description shown in browser tabs, Google results and link previews.
export const metadata: Metadata = {
  title: SITE.name,
  description: `${SITE.name} scans financial spreadsheets for errors, duplicates and fraud patterns, right in your browser.`,
  manifest: '/manifest.json', // lets people "install" Benfora as an app (PWA)
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode; // the page being shown
}) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body className="font-sans">
        {children}
        {/* Counts visits and actions (e.g. "scan completed"), never file contents. Only runs if the keys are set in Vercel. */}
        <AnalyticsProvider />
      </body>
    </html>
  );
}

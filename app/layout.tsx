import './globals.css';
import type { Metadata, Viewport } from 'next';
import { Inter, JetBrains_Mono, Noto_Sans_SC } from 'next/font/google';
import { Analytics } from '@vercel/analytics/next';
import Shell from '@/components/Shell';
import SyncAgent from '@/components/SyncAgent';

const sans = Inter({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono', display: 'swap' });
const sc = Noto_Sans_SC({ weight: ['400', '500', '700'], subsets: ['latin'], variable: '--font-sc', display: 'swap', preload: false });

export const metadata: Metadata = {
  title: { default: 'DB GenAI Quest · Databricks Generative AI Engineer Associate', template: '%s · DB GenAI Quest' },
  description: 'Bilingual (English / 简体中文) gamified preparation for the Databricks Certified Generative AI Engineer Associate exam.',
};
export const viewport: Viewport = { themeColor: '#070b16', width: 'device-width', initialScale: 1 };

// Theme is applied before paint to avoid a flash.
const themeScript = `try{var s=JSON.parse(localStorage.getItem('dbgenai-quest')||'{}');document.documentElement.dataset.theme=(s.state&&s.state.theme)||'dark'}catch(e){document.documentElement.dataset.theme='dark'}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" className={`${sans.variable} ${mono.variable} ${sc.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body style={{ fontFamily: 'var(--font-sans), var(--font-sc), system-ui, sans-serif' }}>
        <Shell>{children}</Shell>
        <SyncAgent />
        <Analytics />
      </body>
    </html>
  );
}

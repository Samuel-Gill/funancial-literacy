import type {Metadata} from 'next';
import './globals.css';
import {RegisterWorker} from '@/components/register-worker';

export const metadata: Metadata = {
  title: 'Funancial Literacy | Make it Make Cents!',
  description: 'Financial literacy learning for grades 1–5.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      {url: '/brand/favicon-16.png', sizes: '16x16', type: 'image/png'},
      {url: '/brand/favicon-32.png', sizes: '32x32', type: 'image/png'},
      {url: '/brand/icon-192.png', sizes: '192x192', type: 'image/png'},
    ],
    apple: [{url: '/brand/apple-touch-icon.png', sizes: '180x180', type: 'image/png'}],
  },
};

export default function Layout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        {children}
        <RegisterWorker />
      </body>
    </html>
  );
}

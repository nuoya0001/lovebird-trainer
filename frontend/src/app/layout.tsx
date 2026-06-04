/**
 * 牡丹鹦鹉训练系统 - 根布局
 */

import type { Metadata } from 'next';
import './globals.css';
import { NavBar } from '../components/NavBar';

export const metadata: Metadata = {
  title: '牡丹鹦鹉训练系统',
  description: '牡丹鹦鹉自动语音训练系统 - Web 控制台',
  viewport: 'width=device-width, initial-scale=1',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@300;400;500;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen">
        <NavBar />
        <main className="max-w-6xl mx-auto px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </body>
    </html>
  );
}

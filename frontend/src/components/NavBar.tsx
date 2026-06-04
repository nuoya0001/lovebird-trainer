'use client';

/**
 * 顶部导航栏
 * 包含页面导航和系统标题
 */

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import clsx from 'clsx';

const NAV_ITEMS = [
  { href: '/', label: '控制台', icon: '🎮' },
  { href: '/words', label: '训练词', icon: '📝' },
  { href: '/playlist', label: '播放列表', icon: '🔮' },
  { href: '/schedules', label: '时间计划', icon: '⏰' },
  { href: '/logs', label: '日志', icon: '📋' },
];

export function NavBar() {
  const pathname = usePathname();

  return (
    <nav className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-2">
            <span className="text-2xl">🦜</span>
            <span className="text-lg font-bold text-gray-800 hidden sm:inline">
              牡丹鹦鹉训练系统
            </span>
            <span className="text-lg font-bold text-gray-800 sm:hidden">
              训练系统
            </span>
          </Link>

          {/* 导航链接 */}
          <div className="flex space-x-1">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={clsx(
                  'px-3 py-2 rounded-lg text-sm font-medium transition-colors',
                  pathname === item.href
                    ? 'bg-lovebird-50 text-lovebird-700'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100',
                )}
              >
                <span className="mr-1">{item.icon}</span>
                <span className="hidden sm:inline">{item.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </nav>
  );
}

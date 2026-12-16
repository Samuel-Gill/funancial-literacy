'use client';
import { useState, useRef, type ReactNode } from 'react';
import Link from 'next/link';
import { adminUrl } from '@/lib/admin/types';
import { titles } from '@/lib/admin/types';
const paths = {
  overview: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  schools: 'M2 9l10-6 10 6H2z M5 12v6m5-6v6m4-6v6m5-6v6M3 21h18',
  classes: 'M3 4h18v13H3z M8 21l4-4 4 4 M7 8h10 M7 12h5',
  users: 'M14 21v-2a6 6 0 0 0-12 0v2 M12 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M16 4a4 4 0 0 1 0 7m1 3q5 1 5 7',
  students: 'M2 9l10-5 10 5-10 5z M6 12v5q6 5 12 0v-5 M22 9v7',
  guardians: 'M12 2L4 5v6q0 7 8 11 8-4 8-11V5z M8 12l3 3 5-6',
  imports: 'M4 15v5h16v-5 M12 16V3 M7 8l5-5 5 5',
  audit: 'M3 11a9 9 0 1 1 2 7 M3 5v6h6 M12 7v6l3 2',
  requests: 'M5 3h14v18H5z M9 8h6 M9 12h6 M9 16h3',
  create: 'M12 4v16M4 12h16',
  settings: 'M3 6h5m4 0h9M3 12h11m4 0h3M3 18h5m4 0h9 M8 4v4h4V4z M14 10v4h4v-4z M8 16v4h4v-4z',
};
export function AdminLayout({
  membership,
  platform,
  view,
  children,
}: {
  membership: string;
  platform: boolean;
  view: string;
  children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false),
    [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const pages: (keyof typeof paths)[] = platform
    ? ['create', 'requests', 'settings']
    : [
        'overview',
        'schools',
        'classes',
        'users',
        'students',
        'guardians',
        'imports',
        'requests',
        'audit',
        'settings',
      ];
  return (
    <div className="console" data-compact={collapsed}>
      <aside
        className="console-rail"
        data-open={open}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setOpen(false);
            toggle.current?.focus();
          }
        }}
      >
        <button
          ref={toggle}
          className="rail-mobile"
          type="button"
          aria-controls="admin-links"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          Administration <span aria-hidden="true">{open ? '−' : '+'}</span>
        </button>
        <button
          className="rail-desktop"
          type="button"
          title={collapsed ? 'Expand navigation' : 'Collapse navigation'}
          aria-label={collapsed ? 'Expand navigation' : 'Collapse navigation'}
          aria-expanded={!collapsed}
          onClick={() => setCollapsed(!collapsed)}
        >
          {!collapsed && 'Administration'} <span aria-hidden="true">{collapsed ? '»' : '«'}</span>
        </button>
        <nav aria-label="Administration" id="admin-links">
          {pages.map((page) => {
            const title =
              page === 'settings' ? 'Appearance' : page === 'create' ? 'New district' : titles[page];
            const current = page === view || (page === 'users' && ['detail', 'create'].includes(view));
            return (
              <Link
                key={page}
                aria-label={title}
                title={title}
                aria-current={current ? 'page' : undefined}
                onClick={() => setOpen(false)}
                href={page === 'settings' ? '/settings?membership=' + membership : adminUrl(membership, page)}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  width="19"
                  height="19"
                  stroke="currentColor"
                  fill="none"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d={paths[page]} />
                </svg>
                <span>{title}</span>
              </Link>
            );
          })}
        </nav>
      </aside>
      <div className="console-main">{children}</div>
    </div>
  );
}

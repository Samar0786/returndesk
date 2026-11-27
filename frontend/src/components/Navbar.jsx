'use client';

import Link from 'next/link';
import { PackageCheck } from 'lucide-react';

export default function Navbar({ rightSlot = null }) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/20 transition group-hover:bg-indigo-700">
            <PackageCheck className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <span className="block text-base font-bold tracking-tight text-slate-900">
              ReturnDesk
            </span>
            <span className="hidden text-[11px] font-medium text-slate-500 sm:block">
              Support Returns &amp; Replacements
            </span>
          </div>
        </Link>

        {rightSlot && <div className="flex items-center gap-2">{rightSlot}</div>}
      </div>
    </header>
  );
}
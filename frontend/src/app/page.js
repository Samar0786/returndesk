import { Suspense } from 'react';
import ReturnsDesk from '@/components/ReturnsDesk';

function DeskFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
      Loading ReturnDesk...
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<DeskFallback />}>
      <ReturnsDesk />
    </Suspense>
  );
}
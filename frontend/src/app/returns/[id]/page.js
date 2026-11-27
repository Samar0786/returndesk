import { Suspense } from 'react';
import RequestDetail from '@/components/RequestDetail';

async function ReturnDetailLoader({ params }) {
  const { id } = await params;
  return <RequestDetail id={id} />;
}

function DetailFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
      Loading return request...
    </div>
  );
}

export default function ReturnDetailPage({ params }) {
  return (
    <Suspense fallback={<DetailFallback />}>
      <ReturnDetailLoader params={params} />
    </Suspense>
  );
}
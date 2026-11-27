'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus } from 'lucide-react';
import ReturnsDesk from '@/components/ReturnsDesk';
import ReturnFormModal from '@/components/ReturnFormModal';

export default function DeskShell() {
  const router = useRouter();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  function handleCreated(createdRequest) {
    setIsCreateOpen(false);
    setRefreshKey((k) => k + 1);
    router.push(`/returns/${createdRequest.id}`);
  }

  return (
    <>
      <ReturnsDesk
        refreshKey={refreshKey}
        headerAction={
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white shadow-xs shadow-indigo-600/20 transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            <span>New Request</span>
          </button>
        }
      />

      <ReturnFormModal
        isOpen={isCreateOpen}
        mode="create"
        onClose={() => setIsCreateOpen(false)}
        onSuccess={handleCreated}
      />
    </>
  );
}
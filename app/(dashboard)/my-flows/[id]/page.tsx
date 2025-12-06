'use client';

import { useEffect, Suspense } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';

/**
 * このページは廃止されました
 * /navi/workflow?id=[id] にリダイレクトします
 */
function RedirectToWorkflow() {
  const router = useRouter();
  const params = useParams();
  
  useEffect(() => {
    if (params.id) {
      router.replace(`/navi/workflow?id=${params.id}`);
    }
  }, [params.id, router]);
  
  return (
    <div className="flex items-center justify-center h-screen">
      <div className="text-center">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400 mx-auto mb-4" />
        <p className="text-gray-600">リダイレクト中...</p>
      </div>
    </div>
  );
}

export default function SavedWorkflowPageRedirect() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    }>
      <RedirectToWorkflow />
    </Suspense>
  );
}

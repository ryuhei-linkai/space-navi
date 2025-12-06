import { Suspense } from 'react';
import { Login } from '../login';

export default function SignInPage() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] flex items-center justify-center">Loading...</div>}>
      <Login mode="signin" />
    </Suspense>
  );
}

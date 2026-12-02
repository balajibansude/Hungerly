import { BrandSplash } from '@hungerly/ui';
import { useEffect, type ReactNode } from 'react';

import { brand } from '@/features/brand/brand';
import { useServices } from '@/services';

import { useSessionStore } from './session';

/** One restore per app launch, even if React mounts the gate twice (StrictMode, fast refresh). */
let restoring: Promise<void> | null = null;

/**
 * Restores the saved session once, before any screen renders, whichever screen the app opens on.
 *
 * Doing this on the start route alone missed every other entry point: a reload or deep link
 * straight to /restaurants, /cart or an order (web URLs, notification taps) showed the customer
 * as a guest although they were signed in. Restoring twice in parallel would also be wrong: each
 * restore rotates the refresh token, and the server treats a reused one as theft.
 */
export function SessionGate({ children }: { children: ReactNode }) {
  const { auth } = useServices();
  const isRestored = useSessionStore((s) => s.isRestored);
  const markRestored = useSessionStore((s) => s.markRestored);

  useEffect(() => {
    if (isRestored || restoring) return;
    restoring = auth
      .restoreSession()
      .then(markRestored)
      .catch(() => markRestored(null))
      .finally(() => {
        restoring = null;
      });
  }, [auth, isRestored, markRestored]);

  if (!isRestored) return <BrandSplash name={brand.name} logo={brand.logo} />;
  return <>{children}</>;
}

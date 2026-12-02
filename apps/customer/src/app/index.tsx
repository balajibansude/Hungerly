import { Redirect } from 'expo-router';

import { entryRouteFor, useSessionStore } from '@/features/auth/session';

/**
 * Startup: the saved session has already been checked by `SessionGate` (in the root layout,
 * behind the logo splash), so go straight to Home — signed in or as a guest.
 */
export default function Index() {
  const session = useSessionStore((s) => s.session);
  return <Redirect href={entryRouteFor({ session })} />;
}

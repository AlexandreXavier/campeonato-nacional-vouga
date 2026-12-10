'use client';

import type { ReactNode } from 'react';
import { ConvexReactClient } from 'convex/react';
import { ConvexProviderWithClerk } from 'convex/react-clerk';
import { useAuth } from '@clerk/nextjs';

const url = process.env.NEXT_PUBLIC_CONVEX_URL;
if (!url) throw new Error('Missing NEXT_PUBLIC_CONVEX_URL');
const convex = new ConvexReactClient(url);

/** Convex client that sends the Clerk session token ("convex" JWT template) with every call. */
export function ConvexClientProvider({ children }: { children: ReactNode }) {
  return (
    <ConvexProviderWithClerk client={convex} useAuth={useAuth}>
      {children}
    </ConvexProviderWithClerk>
  );
}

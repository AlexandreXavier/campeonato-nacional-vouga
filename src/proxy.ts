import { clerkMiddleware } from '@clerk/nextjs/server';
import { SIGN_IN_PATH } from './components/conta/rotas';

// The optional regatta library checks its own session without redirecting guests.
export default clerkMiddleware(
  async (auth, req) => {
    if (req.nextUrl.pathname !== '/api/regata' && !req.nextUrl.pathname.startsWith(SIGN_IN_PATH)) await auth.protect();
  },
  { signInUrl: SIGN_IN_PATH },
);

// Only the account area runs through Clerk: public pages stay static and untouched (ADR 0003).
// `:path+` keeps the public /inscricoes page out while covering its sub-pages.
export const config = {
  matcher: ['/api/regata', '/entrar/:path*', '/admin/:path*', '/inscricoes/:path+'],
};

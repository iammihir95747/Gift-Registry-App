import { initTRPC } from '@trpc/server';
import superjson from 'superjson';
import { Context } from './create-context';

// Create a new instance of tRPC with context type
const t = initTRPC.context<Context>().create({
  transformer: superjson,
});

// Export reusable router and procedure helpers
export const router = t.router;
export const publicProcedure = t.procedure;

// Create a middleware to check if user is authenticated
const isAuthed = t.middleware(({ ctx, next }) => {
  // In a real app, you would check if the user is authenticated
  // For now, we'll just pass through
  return next({
    ctx: {
      // Add user info to context if available
      // user: ctx.user
    },
  });
});

// Export a protected procedure that requires authentication
export const protectedProcedure = t.procedure.use(isAuthed);
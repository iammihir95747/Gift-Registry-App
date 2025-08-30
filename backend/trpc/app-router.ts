// backend/trpc/appRouter.ts
import { router } from './trpc';
import { authRouter } from './routes/Auth/reset-password';
import { setupDatabaseProcedure } from './routes/database/setup/route';

export const appRouter = router({
  database: router({
    setup: setupDatabaseProcedure,
  }),
  auth: authRouter,
});

export type AppRouter = typeof appRouter;
